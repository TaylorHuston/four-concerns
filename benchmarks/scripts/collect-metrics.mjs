#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..", "..");

const WORKFLOW_PATH_PATTERNS = [
  /^openspec\//,
  /^\.sourcespec\//,
  /^\.sdd\//,
  /^specs\//,
  /^features\//,
  /^\.agents\//,
  /^\.claude\//,
  /^\.pi\//,
  /^\.serena\//,
  /^\.scip\//,
  /^index\.scip$/,
  /^AGENTS\.md$/,
  /^CLAUDE\.md$/,
];

function printHelp() {
  console.log(`Usage:
  node benchmarks/scripts/collect-metrics.mjs [options]

Options:
  --app <name>          Collect all runs under benchmarks/<app>/implementations/ (default: mylibrary-spec)
  --repo <path>         Collect a specific run repository (repeatable; overrides --app)
  --sessions-dir <dir>  Pi sessions root (default: ~/.pi/agent/sessions)
  --out <file>          Write Markdown report to file instead of stdout
  --json                Emit machine-readable JSON instead of Markdown
  -h, --help            Show this help message

Examples:
  # Compare all runs for MyLibrary:
  node benchmarks/scripts/collect-metrics.mjs --app mylibrary-spec

  # Compare all runs for Outline:
  node benchmarks/scripts/collect-metrics.mjs --app outline-spec

  # Inspect a single external run directory:
  node benchmarks/scripts/collect-metrics.mjs --repo ~/src/four-concerns-runs/outline-control-sol62
`);
}

function parseArgs(argv) {
  const opts = {
    app: "mylibrary-spec",
    repos: [],
    sessionsDir: path.join(os.homedir(), ".pi", "agent", "sessions"),
    out: null,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg.startsWith("--")) {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error(`Missing value for ${arg}`);
      }
      i += 1;
      switch (arg) {
        case "--app":
          opts.app = next;
          break;
        case "--repo":
          opts.repos.push(path.resolve(next));
          break;
        case "--sessions-dir":
          opts.sessionsDir = path.resolve(next);
          break;
        case "--out":
          opts.out = path.resolve(next);
          break;
        default:
          throw new Error(`Unknown option: ${arg}`);
      }
    } else {
      throw new Error(`Unexpected positional argument: ${arg}`);
    }
  }
  return opts;
}

function isWorkflowPath(relPath) {
  const normalized = relPath.replaceAll("\\", "/");
  return WORKFLOW_PATH_PATTERNS.some((re) => re.test(normalized));
}

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function emptyDiffBucket() {
  return { files: new Set(), added: 0, deleted: 0 };
}

function accumulateNumstat(output, appBucket, workflowBucket) {
  if (!output) {
    return;
  }
  for (const line of output.split("\n")) {
    if (!line.trim()) {
      continue;
    }
    const parts = line.split("\t");
    if (parts.length < 3) {
      continue;
    }
    const [rawAdd, rawDel, ...rest] = parts;
    const filePath = rest.join("\t");
    const added = rawAdd === "-" ? 0 : Number.parseInt(rawAdd, 10) || 0;
    const deleted = rawDel === "-" ? 0 : Number.parseInt(rawDel, 10) || 0;
    const bucket = isWorkflowPath(filePath) ? workflowBucket : appBucket;
    bucket.files.add(filePath);
    bucket.added += added;
    bucket.deleted += deleted;
  }
}

function countLinesSafe(fullPath) {
  try {
    const stat = fs.statSync(fullPath);
    if (!stat.isFile() || stat.size > 2 * 1024 * 1024) {
      return 0;
    }
    const buf = fs.readFileSync(fullPath);
    if (buf.includes(0)) {
      return 0; // skip binary
    }
    const str = buf.toString("utf8");
    if (!str) {
      return 0;
    }
    return str.split("\n").length;
  } catch {
    return 0;
  }
}

function collectGitMetrics(repoDir) {
  if (!fs.existsSync(path.join(repoDir, ".git"))) {
    return null;
  }

  const logRaw = git(repoDir, ["log", "--reverse", "--format=%H%x09%h%x09%s"]);
  const commits = logRaw
    ? logRaw.split("\n").map((line) => {
        const [sha, shortSha, ...subjectParts] = line.split("\t");
        return { sha, shortSha, subject: subjectParts.join("\t") };
      })
    : [];

  if (commits.length === 0) {
    return { baseCommit: null, commits: [], workingTree: null, net: null };
  }

  const baseCommit = commits[0];
  const commitDetails = [];

  for (let i = 1; i < commits.length; i += 1) {
    const prev = commits[i - 1];
    const curr = commits[i];
    const app = emptyDiffBucket();
    const workflow = emptyDiffBucket();
    const numstat = git(repoDir, ["diff", "--numstat", prev.sha, curr.sha]);
    accumulateNumstat(numstat, app, workflow);
    commitDetails.push({
      shortSha: curr.shortSha,
      subject: curr.subject,
      app: { files: app.files.size, added: app.added, deleted: app.deleted },
      workflow: {
        files: workflow.files.size,
        added: workflow.added,
        deleted: workflow.deleted,
      },
    });
  }

  // Net diff from initial baseline commit through HEAD + any uncommitted work
  const netApp = emptyDiffBucket();
  const netWorkflow = emptyDiffBucket();
  const netTracked = git(repoDir, ["diff", "--numstat", baseCommit.sha]);
  accumulateNumstat(netTracked, netApp, netWorkflow);

  // Check uncommitted working-tree changes separately as well
  const wtApp = emptyDiffBucket();
  const wtWorkflow = emptyDiffBucket();
  const wtTracked = git(repoDir, ["diff", "--numstat", "HEAD"]);
  accumulateNumstat(wtTracked, wtApp, wtWorkflow);

  const untrackedRaw = git(repoDir, ["ls-files", "--others", "--exclude-standard"]);
  if (untrackedRaw) {
    for (const rel of untrackedRaw.split("\n").filter(Boolean)) {
      const lines = countLinesSafe(path.join(repoDir, rel));
      for (const target of [
        isWorkflowPath(rel) ? wtWorkflow : wtApp,
        isWorkflowPath(rel) ? netWorkflow : netApp,
      ]) {
        target.files.add(rel);
        target.added += lines;
      }
    }
  }

  const hasWorkingTree = wtApp.files.size > 0 || wtWorkflow.files.size > 0;

  return {
    baseCommit: { shortSha: baseCommit.shortSha, subject: baseCommit.subject },
    commits: commitDetails,
    workingTree: hasWorkingTree
      ? {
          app: {
            files: wtApp.files.size,
            added: wtApp.added,
            deleted: wtApp.deleted,
          },
          workflow: {
            files: wtWorkflow.files.size,
            added: wtWorkflow.added,
            deleted: wtWorkflow.deleted,
          },
        }
      : null,
    net: {
      app: {
        files: netApp.files.size,
        added: netApp.added,
        deleted: netApp.deleted,
      },
      workflow: {
        files: netWorkflow.files.size,
        added: netWorkflow.added,
        deleted: netWorkflow.deleted,
      },
    },
  };
}

function toPiSlug(absPath) {
  return `--${absPath.replace(/^[/\\]+/, "").replace(/[/\\:]/g, "-")}--`;
}

function extractPromptPreview(content) {
  let raw = "";
  if (typeof content === "string") {
    raw = content;
  } else if (Array.isArray(content)) {
    raw = content
      .filter((b) => b?.type === "text" && typeof b.text === "string")
      .map((b) => b.text)
      .join(" ");
  }

  // Collapse Pi's injected <skill name="...">...</skill> blocks into a concise [/skill-name] prefix
  const skillNames = [];
  raw = raw.replace(
    /<skill\s+name="([^"]+)"[^>]*>[\s\S]*?<\/skill>/g,
    (_match, name) => {
      skillNames.push(`/${name}`);
      return " ";
    },
  );

  const prefix = skillNames.length > 0 ? `[${skillNames.join(", ")}] ` : "";
  const singleLine = `${prefix}${raw.replace(/\s+/g, " ").trim()}`.trim();
  if (!singleLine) {
    return "(empty)";
  }
  return singleLine.length > 56 ? `${singleLine.slice(0, 53)}...` : singleLine;
}

function parsePiSessionFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8").trim();
  if (!raw) {
    return null;
  }

  const entries = raw
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));

  const header = entries.find((e) => e.type === "session");
  const messages = entries.filter((e) => e.type === "message");

  let userPrompts = 0;
  let assistantTurns = 0;
  let firstPrompt = null;
  let model = null;

  const usage = {
    input: 0,
    cacheRead: 0,
    cacheWrite: 0,
    output: 0,
    reasoning: 0,
    totalTokens: 0,
    costUsd: 0,
  };
  const toolCounts = {};

  // Sum consecutive step deltas inside each user-initiated turn, ignoring idle/approval pauses > 5m
  const MAX_STEP_GAP_MS = 5 * 60 * 1000;
  let activeMs = 0;
  let prevStepTs = null;

  for (const entry of entries) {
    if (entry.type === "model_change" && entry.modelId) {
      model = entry.modelId;
    }
  }

  for (const entry of messages) {
    const role = entry.message?.role;
    const ts = entry.timestamp ? Date.parse(entry.timestamp) : null;

    if (role === "user") {
      prevStepTs = ts;
      userPrompts += 1;
      if (!firstPrompt) {
        firstPrompt = extractPromptPreview(entry.message?.content);
      }
    } else if (ts !== null) {
      if (prevStepTs !== null && ts > prevStepTs) {
        const delta = ts - prevStepTs;
        if (delta <= MAX_STEP_GAP_MS) {
          activeMs += delta;
        }
      }
      prevStepTs = ts;
    }

    if (role === "assistant") {
      assistantTurns += 1;
      if (entry.message?.model && !model) {
        model = entry.message.model;
      }
      const u = entry.message?.usage;
      if (u) {
        usage.input += u.input ?? 0;
        usage.cacheRead += u.cacheRead ?? 0;
        usage.cacheWrite += u.cacheWrite ?? 0;
        usage.output += u.output ?? 0;
        usage.reasoning += u.reasoning ?? 0;
        usage.totalTokens += u.totalTokens ?? 0;
        usage.costUsd += u.cost?.total ?? 0;
      }

      if (Array.isArray(entry.message?.content)) {
        for (const block of entry.message.content) {
          if (block?.type === "toolCall" && block.name) {
            toolCounts[block.name] = (toolCounts[block.name] ?? 0) + 1;
          }
        }
      }
    }
  }

  if (assistantTurns === 0 && userPrompts === 0) {
    return null;
  }

  const totalToolCalls = Object.values(toolCounts).reduce((a, b) => a + b, 0);

  return {
    file: path.basename(filePath),
    startedAt: header?.timestamp ?? null,
    cwd: header?.cwd ?? null,
    model,
    firstPrompt: firstPrompt ?? "(none)",
    userPrompts,
    assistantTurns,
    activeSeconds: Math.round(activeMs / 1000),
    totalToolCalls,
    toolCounts,
    usage: {
      ...usage,
      costUsd: Number(usage.costUsd.toFixed(4)),
    },
  };
}

function collectPiMetrics(repoDir, sessionsRoot) {
  if (!fs.existsSync(sessionsRoot)) {
    return { sessionDir: null, sessions: [], totals: null };
  }

  const candidates = new Set([path.resolve(repoDir)]);
  try {
    candidates.add(fs.realpathSync(repoDir));
  } catch {
    // Ignore realpath failure
  }

  let matchedDir = null;
  for (const candidate of candidates) {
    const slugDir = path.join(sessionsRoot, toPiSlug(candidate));
    if (fs.existsSync(slugDir)) {
      matchedDir = slugDir;
      break;
    }
  }

  if (!matchedDir) {
    return { sessionDir: null, sessions: [], totals: null };
  }

  const sessions = fs
    .readdirSync(matchedDir)
    .filter((f) => f.endsWith(".jsonl"))
    .sort()
    .map((f) => parsePiSessionFile(path.join(matchedDir, f)))
    .filter(Boolean);

  const totals = {
    sessionCount: sessions.length,
    userPrompts: 0,
    assistantTurns: 0,
    activeSeconds: 0,
    totalToolCalls: 0,
    toolCounts: {},
    input: 0,
    cacheRead: 0,
    cacheWrite: 0,
    output: 0,
    reasoning: 0,
    totalTokens: 0,
    costUsd: 0,
  };

  for (const s of sessions) {
    totals.userPrompts += s.userPrompts;
    totals.assistantTurns += s.assistantTurns;
    totals.activeSeconds += s.activeSeconds;
    totals.totalToolCalls += s.totalToolCalls;
    totals.input += s.usage.input;
    totals.cacheRead += s.usage.cacheRead;
    totals.cacheWrite += s.usage.cacheWrite;
    totals.output += s.usage.output;
    totals.reasoning += s.usage.reasoning;
    totals.totalTokens += s.usage.totalTokens;
    totals.costUsd += s.usage.costUsd;
    for (const [tool, count] of Object.entries(s.toolCounts)) {
      totals.toolCounts[tool] = (totals.toolCounts[tool] ?? 0) + count;
    }
  }
  totals.costUsd = Number(totals.costUsd.toFixed(4));

  return { sessionDir: matchedDir, sessions, totals };
}

function fmtInt(n) {
  return n.toLocaleString("en-US");
}

function fmtTokensShort(n) {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(2)}M`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(1)}k`;
  }
  return String(n);
}

function fmtDuration(sec) {
  if (sec < 60) {
    return `${sec}s`;
  }
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}m ${rem}s`;
}

function fmtDiffCell(bucket) {
  if (!bucket || bucket.files === 0) {
    return "0 files";
  }
  return `${bucket.files}f (+${fmtInt(bucket.added)} / -${fmtInt(bucket.deleted)})`;
}

function fmtTools(toolCounts) {
  const entries = Object.entries(toolCounts).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    return "-";
  }
  return entries.map(([k, v]) => `${k}:${v}`).join(", ");
}

function renderMarkdown(title, runs) {
  const lines = [];
  lines.push(`# Benchmark Metrics — ${title}`);
  lines.push("");
  lines.push("## Summary Across Runs");
  lines.push("");
  lines.push(
    "| Run | Sessions | Prompts | Turns | Tool Calls | Active Time | Uncached In | Cache Read | Output | Cost ($) | App & Test Diff | Specs & Workflow Diff |",
  );
  lines.push(
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |",
  );

  for (const run of runs) {
    const t = run.pi.totals;
    const net = run.git?.net;
    lines.push(
      `| **${run.name}** | ${t ? t.sessionCount : 0} | ${t ? t.userPrompts : 0} | ${t ? t.assistantTurns : 0} | ${t ? t.totalToolCalls : 0} | ${t ? fmtDuration(t.activeSeconds) : "-"} | ${t ? fmtTokensShort(t.input) : "-"} | ${t ? fmtTokensShort(t.cacheRead) : "-"} | ${t ? fmtTokensShort(t.output) : "-"} | ${t ? `$${t.costUsd.toFixed(2)}` : "-"} | ${fmtDiffCell(net?.app)} | ${fmtDiffCell(net?.workflow)} |`,
    );
  }
  lines.push("");

  for (const run of runs) {
    lines.push(`## Run: \`${run.name}\``);
    lines.push("");

    if (run.pi.sessions.length > 0) {
      lines.push("### Pi Sessions");
      lines.push("");
      lines.push(
        "| # | Started (UTC) | First Prompt | Prompts | Turns | Active | In / Cache / Out | Cost ($) | Tools |",
      );
      lines.push(
        "| ---: | --- | --- | ---: | ---: | ---: | --- | ---: | --- |",
      );
      run.pi.sessions.forEach((s, idx) => {
        const started = s.startedAt
          ? s.startedAt.replace("T", " ").slice(0, 16)
          : s.file.slice(0, 16);
        const promptSafe = s.firstPrompt.replaceAll("|", "\\|");
        const tokSummary = `${fmtTokensShort(s.usage.input)} / ${fmtTokensShort(s.usage.cacheRead)} / ${fmtTokensShort(s.usage.output)}`;
        lines.push(
          `| ${idx + 1} | ${started} | ${promptSafe} | ${s.userPrompts} | ${s.assistantTurns} | ${fmtDuration(s.activeSeconds)} | ${tokSummary} | $${s.usage.costUsd.toFixed(2)} | ${fmtTools(s.toolCounts)} |`,
        );
      });
      lines.push("");
    } else {
      lines.push("_No Pi session logs found for this repository path._");
      lines.push("");
    }

    if (run.git) {
      lines.push("### Git Commits & Working Tree");
      lines.push("");
      lines.push("| Ref | Description | App & Test Diff | Specs & Workflow Diff |");
      lines.push("| --- | --- | --- | --- |");
      for (const c of run.git.commits) {
        lines.push(
          `| \`${c.shortSha}\` | ${c.subject.replaceAll("|", "\\|")} | ${fmtDiffCell(c.app)} | ${fmtDiffCell(c.workflow)} |`,
        );
      }
      if (run.git.workingTree) {
        lines.push(
          `| _(dirty)_ | Uncommitted working tree changes | ${fmtDiffCell(run.git.workingTree.app)} | ${fmtDiffCell(run.git.workingTree.workflow)} |`,
        );
      }
      if (run.git.commits.length === 0 && !run.git.workingTree) {
        lines.push("| - | _No commits or changes past baseline_ | 0 files | 0 files |");
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}

function discoverRepos(opts) {
  if (opts.repos.length > 0) {
    return {
      title: opts.repos.map((r) => path.basename(r)).join(", "),
      repos: opts.repos,
    };
  }

  const implDir = path.join(repoRoot, "benchmarks", opts.app, "implementations");
  if (!fs.existsSync(implDir)) {
    throw new Error(`Implementations directory not found: ${implDir}`);
  }

  const repos = fs
    .readdirSync(implDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("."))
    .map((d) => path.join(implDir, d.name))
    .filter((dir) => fs.existsSync(path.join(dir, ".git")))
    .sort();

  return { title: opts.app, repos };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const { title, repos } = discoverRepos(opts);
  if (repos.length === 0) {
    throw new Error(`No initialized run repositories found for ${title}`);
  }

  const runs = repos.map((dir) => ({
    name: path.basename(dir),
    path: dir,
    pi: collectPiMetrics(dir, opts.sessionsDir),
    git: collectGitMetrics(dir),
  }));

  const output = opts.json
    ? `${JSON.stringify({ title, generatedAt: new Date().toISOString(), runs }, null, 2)}\n`
    : `${renderMarkdown(title, runs)}\n`;

  if (opts.out) {
    fs.writeFileSync(opts.out, output, "utf8");
    console.log(`Wrote metrics report to ${opts.out}`);
  } else {
    process.stdout.write(output);
  }
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
