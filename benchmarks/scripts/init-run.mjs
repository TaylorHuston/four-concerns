#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..", "..");

function printHelp() {
  console.log(`Usage:
  node benchmarks/scripts/init-run.mjs --run <name> [options]

Options:
  --run <name>          Required run name (e.g. control-sol62, sourcespec-sol62)
  --app <name>          Benchmark spec under benchmarks/ (default: mylibrary-spec)
  --prd <file>          PRD filename under benchmarks/<app>/ (default: PRD.md)
  --starter <name>      Starter under benchmarks/starters/ (default: react-express-prisma-sqlite)
  --ref <git-ref>       Git commit/tag to archive from (default: HEAD)
  --from-repo <path>    Initialize from an external brownfield Git repo instead of a starter
  --from-run <path>     Fork from a frozen existing run Git repo instead of a starter
  --out <path>          Destination directory (default: benchmarks/<app>/implementations/<run>)
  --methodology <text>  Methodology label for RUN.md (default: TBD)
  --model <text>        Model label for RUN.md (default: Sol 6.2 (Medium))
  --harness <text>      Harness label for RUN.md (default: Pi)
  --skip-install        Skip dependency install and test/dev database initialization
  -h, --help            Show this help message
`);
}

function parseArgs(argv) {
  const opts = {
    app: "mylibrary-spec",
    prd: "PRD.md",
    starter: "react-express-prisma-sqlite",
    ref: "HEAD",
    fromRepo: null,
    fromRun: null,
    out: null,
    run: null,
    methodology: "TBD",
    model: "Sol 6.2 (Medium)",
    harness: "Pi",
    skipInstall: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
    } else if (arg === "--skip-install") {
      opts.skipInstall = true;
    } else if (arg.startsWith("--")) {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error(`Missing value for ${arg}`);
      }
      i += 1;
      switch (arg) {
        case "--run":
          opts.run = next;
          break;
        case "--app":
          opts.app = next;
          break;
        case "--prd":
          opts.prd = next;
          break;
        case "--starter":
          opts.starter = next;
          break;
        case "--ref":
          opts.ref = next;
          break;
        case "--from-repo":
          opts.fromRepo = next;
          break;
        case "--from-run":
          opts.fromRun = next;
          break;
        case "--out":
          opts.out = next;
          break;
        case "--methodology":
          opts.methodology = next;
          break;
        case "--model":
          opts.model = next;
          break;
        case "--harness":
          opts.harness = next;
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

function gitOutput(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function archiveToDir(sourceRepo, ref, subpath, stripComponents, destDir) {
  const archiveArgs = subpath
    ? ["archive", "--format=tar", ref, "--", subpath]
    : ["archive", "--format=tar", ref];

  const archive = spawnSync("git", archiveArgs, {
    cwd: sourceRepo,
    maxBuffer: 100 * 1024 * 1024,
  });
  if (archive.status !== 0) {
    const stderr = archive.stderr?.toString("utf8").trim() || "git archive failed";
    throw new Error(stderr);
  }

  const tarArgs = stripComponents > 0
    ? ["-xf", "-", `--strip-components=${stripComponents}`, "-C", destDir]
    : ["-xf", "-", "-C", destDir];

  const extract = spawnSync("tar", tarArgs, { input: archive.stdout });
  if (extract.status !== 0) {
    const stderr = extract.stderr?.toString("utf8").trim() || "tar extract failed";
    throw new Error(stderr);
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  if (!opts.run) {
    throw new Error("Missing required option: --run <name> (use --help for usage)");
  }

  const appDir = path.join(repoRoot, "benchmarks", opts.app);
  const prdSource = path.join(appDir, opts.prd);
  if (!fs.existsSync(prdSource)) {
    throw new Error(`Benchmark PRD not found: ${prdSource}`);
  }

  const destDir = opts.out
    ? path.resolve(opts.out)
    : path.join(appDir, "implementations", opts.run);

  if (fs.existsSync(destDir)) {
    throw new Error(`Destination already exists (refusing to overwrite): ${destDir}`);
  }

  let baselineLabel;
  if (opts.fromRepo && opts.fromRun) {
    throw new Error("Pass at most one of --from-repo or --from-run");
  }
  if (opts.fromRepo) {
    const sourceRepoDir = path.resolve(opts.fromRepo);
    const sha = gitOutput(sourceRepoDir, ["rev-parse", "--short", opts.ref]);
    baselineLabel = `repo/${path.basename(sourceRepoDir)}@${sha}`;
    fs.mkdirSync(destDir, { recursive: true });
    archiveToDir(sourceRepoDir, opts.ref, null, 0, destDir);
  } else if (opts.fromRun) {
    const sourceRunDir = path.resolve(opts.fromRun);
    const sha = gitOutput(sourceRunDir, ["rev-parse", "--short", opts.ref]);
    baselineLabel = `run/${path.basename(sourceRunDir)}@${sha}`;
    fs.mkdirSync(destDir, { recursive: true });
    archiveToDir(sourceRunDir, opts.ref, null, 0, destDir);
  } else {
    const starterSubpath = path.posix.join("benchmarks", "starters", opts.starter);
    let sha;
    try {
      gitOutput(repoRoot, ["cat-file", "-e", `${opts.ref}:${starterSubpath}`]);
      sha = gitOutput(repoRoot, ["rev-parse", "--short", opts.ref]);
    } catch {
      throw new Error(
        `Starter "${starterSubpath}" is not committed at ${opts.ref}. Commit the starter in four-concerns first.`,
      );
    }
    baselineLabel = `starter/${opts.starter}@${sha}`;
    fs.mkdirSync(destDir, { recursive: true });
    archiveToDir(repoRoot, opts.ref, starterSubpath, 3, destDir);
  }

  fs.copyFileSync(prdSource, path.join(destDir, "PRD.md"));

  // Relax host AGENTS.md rules that forbid all new .md files so spec/workflow directories work
  const agentsPath = path.join(destDir, "AGENTS.md");
  if (fs.existsSync(agentsPath)) {
    const agentsContent = fs.readFileSync(agentsPath, "utf8");
    const blanketMdRule = "- Critical – Do not create new markdown (.md) files.";
    if (agentsContent.includes(blanketMdRule)) {
      fs.writeFileSync(
        agentsPath,
        agentsContent.replace(
          blanketMdRule,
          "- Do not create unsolicited top-level markdown (.md) files; specification or workflow files inside dedicated methodology directories (such as `openspec/`, `.sourcespec/`, or `specs/`) are allowed.",
        ),
        "utf8",
      );
    }
  }

  // Replace generic package name with the app slug (keeps run repo looking like a real app)
  const appSlug = opts.app.replace(/-spec$/, "");
  for (const manifest of ["package.json", "package-lock.json"]) {
    const manifestPath = path.join(destDir, manifest);
    if (fs.existsSync(manifestPath)) {
      const content = fs.readFileSync(manifestPath, "utf8");
      fs.writeFileSync(
        manifestPath,
        content.replaceAll('"name": "web-app"', `"name": "${appSlug}"`),
        "utf8",
      );
    }
  }

  // Record run metadata OUTSIDE the run repo so the coding agent is never primed
  const runLogDir = path.join(appDir, "implementations", ".run-logs");
  fs.mkdirSync(runLogDir, { recursive: true });
  const today = new Date().toISOString().slice(0, 10);
  const runDoc = `# Benchmark Run — ${opts.run}

- **App:** ${opts.app}
- **Destination:** \`${destDir}\`
- **Baseline:** \`${baselineLabel}\`
- **Methodology:** ${opts.methodology}
- **Model:** ${opts.model}
- **Harness:** ${opts.harness}
- **Date:** ${today}
`;
  const runLogPath = path.join(runLogDir, `${opts.run}.md`);
  fs.writeFileSync(runLogPath, runDoc, "utf8");

  execFileSync("git", ["init", "-b", "main"], { cwd: destDir, stdio: "inherit" });
  execFileSync("git", ["add", "-A"], { cwd: destDir, stdio: "inherit" });
  execFileSync(
    "git",
    ["commit", "-m", "Initial project setup"],
    { cwd: destDir, stdio: "inherit" },
  );

  const pkgJsonPath = path.join(destDir, "package.json");
  if (!opts.skipInstall && fs.existsSync(pkgJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8"));
    const usesCorepackYarn =
      typeof pkg.packageManager === "string" && pkg.packageManager.startsWith("yarn@");

    if (usesCorepackYarn) {
      const npx = process.platform === "win32" ? "npx.cmd" : "npx";
      execFileSync(npx, ["--yes", "corepack", "yarn", "install", "--immutable"], {
        cwd: destDir,
        stdio: "inherit",
      });
      if (pkg.scripts?.["db:migrate"] && fs.existsSync(path.join(destDir, ".env.test"))) {
        const testEnv = { ...process.env, NODE_ENV: "test" };
        if (pkg.scripts?.["db:rollback"]) {
          spawnSync(npx, ["--yes", "corepack", "yarn", "db:reset"], {
            cwd: destDir,
            env: testEnv,
            stdio: "inherit",
          });
        }
        spawnSync(npx, ["--yes", "corepack", "yarn", "db:create"], {
          cwd: destDir,
          env: testEnv,
          stdio: "ignore",
        });
        execFileSync(npx, ["--yes", "corepack", "yarn", "db:migrate"], {
          cwd: destDir,
          env: testEnv,
          stdio: "inherit",
        });
      }
    } else {
      const npm = process.platform === "win32" ? "npm.cmd" : "npm";
      const installCmd = fs.existsSync(path.join(destDir, "package-lock.json"))
        ? "ci"
        : "install";
      execFileSync(npm, [installCmd], { cwd: destDir, stdio: "inherit" });
      if (pkg.scripts?.["db:reset"]) {
        execFileSync(npm, ["run", "db:reset"], { cwd: destDir, stdio: "inherit" });
      }
    }
  }

  const repoName = `${appSlug}-${opts.run}`;
  console.log(`
Run repository ready: ${destDir}
Run metadata recorded outside repo: ${runLogPath}
Baseline: ${baselineLabel}

Next steps:
  1. Launch your agent session directly inside: ${destDir}
  2. Feed Story 01 from benchmarks/${opts.app}/user-stories/01-*.md
  3. Optional — publish this run as its own GitHub repo:
       cd "${destDir}" && gh repo create ${repoName} --public --source=. --push
`);
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
