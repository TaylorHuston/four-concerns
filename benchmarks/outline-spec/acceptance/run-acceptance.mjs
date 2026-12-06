#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const acceptanceDir = path.dirname(fileURLToPath(import.meta.url));

const STORY_FILES = new Map([
  [1, "01-document-verification.test.ts"],
  [2, "02-collection-verification-policy-and-cadence.test.ts"],
  [3, "03-content-edit-invalidation.test.ts"],
  [4, "04-freeze-verified-documents.test.ts"],
]);

function printHelp() {
  console.log(`Usage:
  node benchmarks/outline-spec/acceptance/run-acceptance.mjs --repo <path> [options]

Options:
  --repo <path>        Path to candidate Outline run repository (required)
  --story <1..4>       Run only a single story's acceptance suite (repeatable)
  --through <1..4>     Run cumulative acceptance suites from Story 01 through <N> (default: 4)
  --skip-migrate       Skip running NODE_ENV=test yarn db:migrate before executing tests
  -h, --help           Show this help message

Examples:
  # Verify Story 01 + regression on cumulative stories through Story 02:
  node benchmarks/outline-spec/acceptance/run-acceptance.mjs \\
    --repo benchmarks/outline-spec/implementations/control-sol62 \\
    --through 2

  # Run only Story 03:
  node benchmarks/outline-spec/acceptance/run-acceptance.mjs \\
    --repo benchmarks/outline-spec/implementations/sourcespec-sol62 \\
    --story 3
`);
}

function parseStoryNum(raw, flag) {
  const num = Number.parseInt(raw, 10);
  if (!STORY_FILES.has(num)) {
    throw new Error(`Invalid value for ${flag}: "${raw}" (expected 1, 2, 3, or 4)`);
  }
  return num;
}

function parseArgs(argv) {
  const opts = {
    repo: null,
    stories: [],
    through: null,
    skipMigrate: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
    } else if (arg === "--skip-migrate") {
      opts.skipMigrate = true;
    } else if (arg.startsWith("--")) {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error(`Missing value for ${arg}`);
      }
      i += 1;
      switch (arg) {
        case "--repo":
          opts.repo = next;
          break;
        case "--story":
          opts.stories.push(parseStoryNum(next, "--story"));
          break;
        case "--through":
          opts.through = parseStoryNum(next, "--through");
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

function resolveSelectedFiles(opts) {
  if (opts.stories.length > 0 && opts.through !== null) {
    throw new Error("Pass either --story or --through, not both");
  }
  const nums =
    opts.stories.length > 0
      ? Array.from(new Set(opts.stories)).sort((a, b) => a - b)
      : Array.from(STORY_FILES.keys()).filter((n) => n <= (opts.through ?? 4));

  return nums.map((n) => STORY_FILES.get(n));
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  if (!opts.repo) {
    throw new Error("Missing required option: --repo <path> (use --help for usage)");
  }

  const repoDir = path.resolve(opts.repo);
  const serverDir = path.join(repoDir, "server");
  const pkgJsonPath = path.join(repoDir, "package.json");
  if (!fs.existsSync(pkgJsonPath) || !fs.existsSync(serverDir)) {
    throw new Error(`Not a valid Outline repository (missing package.json or server/): ${repoDir}`);
  }

  const selectedTestFiles = resolveSelectedFiles(opts);
  const npx = process.platform === "win32" ? "npx.cmd" : "npx";

  if (!opts.skipMigrate) {
    execFileSync(npx, ["--yes", "corepack", "yarn", "db:migrate"], {
      cwd: repoDir,
      env: { ...process.env, NODE_ENV: "test" },
      stdio: "inherit",
    });
  }

  // Stage acceptance files ephemerally inside server/__4c_acceptance__ so Outline's
  // own Vitest config, SWC transforms, @server/* aliases, and node_modules apply
  // cleanly without permanently modifying or polluting the run repository.
  const stageDir = path.join(serverDir, "__4c_acceptance__");
  const cleanup = () => {
    try {
      fs.rmSync(stageDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors on exit
    }
  };

  cleanup();
  process.on("SIGINT", () => {
    cleanup();
    process.exit(130);
  });
  process.on("SIGTERM", () => {
    cleanup();
    process.exit(143);
  });

  try {
    fs.mkdirSync(stageDir, { recursive: true });
    fs.copyFileSync(
      path.join(acceptanceDir, "helpers.ts"),
      path.join(stageDir, "helpers.ts"),
    );

    const relTargets = [];
    for (const file of selectedTestFiles) {
      const src = path.join(acceptanceDir, file);
      if (!fs.existsSync(src)) {
        throw new Error(`Acceptance test file missing: ${src}`);
      }
      fs.copyFileSync(src, path.join(stageDir, file));
      relTargets.push(path.posix.join("server", "__4c_acceptance__", file));
    }

    const res = spawnSync(
      npx,
      [
        "--yes",
        "corepack",
        "yarn",
        "vitest",
        "run",
        "--project",
        "server-shared",
        ...relTargets,
      ],
      {
        cwd: repoDir,
        env: { ...process.env, TZ: "UTC", NODE_ENV: "test" },
        stdio: "inherit",
      },
    );

    process.exitCode = res.status ?? 1;
  } finally {
    cleanup();
  }
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
