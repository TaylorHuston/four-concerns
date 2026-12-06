# Benchmarks

This directory holds method-agnostic, contamination-resistant application specifications used to evaluate workflows, tools, and coding agents against the [Four Concerns](../docs/01-Concept.md) apples-to-apples.

## Target Structure

Each benchmark target lives under `benchmarks/<app>-spec/` and is built around **incremental delivery** rather than one-shotting a monolithic upfront spec:

- `PRD.md` — Behavioral Starter PRD (roles, glossary, non-negotiable domain invariants, external adapter contracts, and intentionally unconstrained architecture). New target PRDs use the [`4c-prd`](../.agents/skills/4c-prd/SKILL.md) skill and template.
- `user-stories/` — Sequenced User Stories delivered one at a time: initial `v1.0` build-up stories followed by realistic post-v1 evolution stories (new fields, cross-cutting invariant changes, and regression constraints).
- `acceptance/` — External black-box verification suite (observable routes, accessible UI roles/labels, and local mock servers for any external APIs) that runs against any conforming implementation regardless of internal stack.
- `implementations/` — Directory for isolated, standalone Git repositories (one per trial run, gitignored by `four-concerns`).

---

## Starting from a Consistent Baseline

Choose the baseline level that matches what a given comparison is trying to measure:

1. **Empty repo (`0 → 1` full greenfield):**
   - Use when comparing methodologies that own their own scaffolding or target different stacks.
   - Fairness comes from pinning the external inputs: identical `PRD.md`, identical stories fed one at a time, and the same external black-box acceptance suite.
2. **Frozen Stack Starter (plumbing-only baseline):**
   - Use when comparing different workflows on the *same* stack so results reflect the workflow rather than 20 minutes of build/tooling setup variance.
   - Shared stack starters live under `benchmarks/starters/<stack-name>/` and contain **plumbing only**:
     - Locked dependencies (`package-lock.json`, `pnpm-lock.yaml`, etc.)
     - Working `dev`, `build`, `typecheck`, `lint`, `test`, and `db:reset` / `db:seed` scripts
     - A bare `GET /health` endpoint and an empty UI shell
     - **Zero** domain tables or feature code, and **zero** methodology files (no `.sourcespec/`, `openspec/`, etc.)
   - Freeze each starter at a known commit or tag (for example, `starter-node-ts-sqlite@v1`) and copy/clone that exact commit into each `implementations/<run-name>/` before starting the run.
3. **Frozen `v1.0` Brownfield Baseline (highest signal for post-v1 change):**
   - Almost any coding agent can scaffold greenfield CRUD; methodologies earn their keep during post-v1 evolution.
   - Build one clean implementation that passes all `v1.0` build-up stories (with zero methodology artifacts installed yet) and freeze it as a tagged `v1.0-baseline` commit.
   - Clone that exact commit into each `implementations/<run-name>/` so every methodology onboards onto the *identical* brownfield codebase before running the post-v1 evolution stories.

---

## Isolation & Run Hygiene

Use [`benchmarks/scripts/init-run.mjs`](scripts/init-run.mjs) to stamp out a clean, standalone Git repository per run from a committed starter (or from a frozen `v1.0` run repo via `--from-run`):

```bash
# Stamp out a run inside benchmarks/mylibrary-spec/implementations/
node benchmarks/scripts/init-run.mjs \
  --run control-sol62 \
  --methodology "Plain agent (Control)"

# Or stamp outside the parent workspace tree if your agent harness walks up past .git
node benchmarks/scripts/init-run.mjs \
  --run control-sol62 \
  --methodology "Plain agent (Control)" \
  --out ~/src/four-concerns-runs/mylibrary-control-sol62

# Or stamp out a brownfield run from a pinned external repository commit
node benchmarks/scripts/init-run.mjs \
  --app outline-spec \
  --from-repo /path/to/outline \
  --ref 48db71c \
  --run control-sol62 \
  --methodology "Plain agent (Control)"
```

To keep trials fair and reproducible:

1. **Standalone Git root per run:** Initialize each `benchmarks/<app>-spec/implementations/<run-name>/` as its own independent Git repository (never tracked inside `four-concerns`).
2. **Launch agents inside the run directory:** Open or root coding agent sessions directly inside `implementations/<run-name>/` so the agent cannot browse sibling runs, unpublished future stories, or parent workspace notes.
3. **Feed stories one at a time:** Start with `PRD.md` (and the chosen baseline), then provide one User Story at a time in sequence. Keep the shared acceptance suite external to the implementation repo.
4. **No cross-peeking:** Do not symlink or reference sibling `implementations/*` folders from inside a run.
5. **Record run metadata outside the run repo:** Keep benchmark metadata (baseline SHA, methodology, model/harness, date) outside the implementation repo—`init-run.mjs` writes it to `benchmarks/<app>-spec/implementations/.run-logs/<run>.md`—and keep the implementation repo itself free of "benchmark", "starter", or "template" wording so coding agents are not primed.

---

## Round 1 Comparison Protocol

Locked defaults for the initial wave of [MyLibrary](mylibrary-spec/) comparisons:

- **Target & stories:** [MyLibrary](mylibrary-spec/) (`PRD.md` + Stories `01`–`05` v1 build-up + Stories `06`–`09` post-v1 evolution)
- **Frozen stack starter:** React (Vite) + Express + Node + TypeScript + SQLite + Prisma (`benchmarks/starters/react-express-prisma-sqlite/`, plumbing only)
- **Harness & model:** Pi running **Sol 6.2 (Medium)** across all runs in the wave
- **Session boundary:** **Fresh Pi session per Story** so each story tests cold-start repository comprehension rather than accumulated chat history
- **Round 1 shortlist:**
  1. **Control (Plain agent):** Pi + `PRD.md` + stories + standard tests (baseline to beat)
  2. **Prose spec workflow:** OpenSpec or GitHub Spec Kit
  3. **Four Concerns:** SourceSpec + Cucumber BDD (`.feature` Behavioral Truth + mechanical catalogs/maps + workflow-agnostic Change Proposals)
  4. **Live LSP retrieval *(optional 4th)*:** Plain agent + Serena MCP
- **Recorded signals (per story / end of run):**
  1. **First-pass acceptance & regressions:** Passed the external black-box acceptance suite on try 1, fix iterations needed, and any regressions on earlier stories.
  2. **Human interventions:** Count of manual nudges or course corrections required.
  3. **Effort / tokens / turns & diff split:** Extracted automatically from Pi session `.jsonl` logs + run Git commits via [`benchmarks/scripts/collect-metrics.mjs`](scripts/collect-metrics.mjs) (`node benchmarks/scripts/collect-metrics.mjs --app <spec-name>`), separating app/test code changes from workflow/spec overhead.
  4. **Post-run drift:** Whether the repository's specs, docs, or maps still match actual application behavior at the end of the story sequence.

---

## Current Benchmark Targets

| Target | Tier | Current Status |
| --- | --- | --- |
| **[MyLibrary](mylibrary-spec/)** | Tier 1 (Greenfield + Evolution) | Starter [PRD.md](mylibrary-spec/PRD.md), sequenced [`user-stories/`](mylibrary-spec/user-stories/) (`01`–`09`), and [mock ISBN server](mylibrary-spec/acceptance/mock-isbn-server.mjs) ready; Playwright `acceptance/` suite planned. |
| **[Outline](outline-spec/)** | Tier 2 (Production Brownfield) | Baseline (`48db71c`) + local Vitest runtime verified; Initiative [PRD.md](outline-spec/PRD.md), sequenced [`user-stories/`](outline-spec/user-stories/) (`01`–`04`), and external Vitest [`acceptance/`](outline-spec/acceptance/) suite ready. |
