# SourceSpec

Up: [Approaches](README.md)

- **Category:** Deterministic Behavior ↔ Code Graph CLI *(active, `0.1.0`)*
- **Links:** [GitHub (`TaylorHuston/sourcespec-dev`)](https://github.com/TaylorHuston/sourcespec-dev) · [One-page guide](https://taylorhuston.me/sourcespec-dev/)
- **Evidence basis:** **Built, evolved, and benchmarked end-to-end** against [`benchmarks/mylibrary-spec`](../../benchmarks/mylibrary-spec/) *(TS/JS + Prisma + Gherkin)*

## Overview

**SourceSpec (`@sourcespec/cli`)** is a standalone, methodology-agnostic CLI for **Implementation Truth** and **Behavior ↔ Code mapping**. It builds an automatic, gitignored local graph cache (`.sourcespec/cache/graph.json`) connecting executable Gherkin specs (`features/*.feature`), tests, HTTP endpoints, TypeScript/JavaScript functions, and database tables/columns—letting engineers and coding agents inspect structure (`inspect`) and query reverse blast radius (`impact`) without maintaining committed YAML catalogs.

An earlier prototype generated committed YAML function, test, and SQLite schema catalogs (`sspc-functions`, `sspc-tests`, `sspc-data-models`) alongside bundled planning skills (`sspc-*`). Round 1 benchmarking on MyLibrary exposed serious friction in that design: committed function catalogs ballooned to 2.3× production LOC (74% anonymous callbacks), brittle UTF-16 offset IDs caused manual closeout churn, and bundling planning skills blurred the boundary with SDD.

The released `0.1.0` architecture replaces committed catalogs with a fast auto-refreshing JSON cache, separates planning skills completely back into independent workflows like [SDD](sdd-skills.md), uses official `@cucumber/gherkin` + `@cucumber/cucumber-expressions` parsing, adds `sourcespec list`, `sourcespec inspect`, and `sourcespec impact`, and keeps agent integration strictly opt-in (`sourcespec init --skill` installs one thin `sourcespec` skill).

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Read-only consumer** | Reads existing `features/*.feature` files (`Feature`, `Rule`, `Scenario`, `Scenario Outline`, `Background`) via `@cucumber/gherkin` and matches step definitions via `@cucumber/cucumber-expressions`. Imposes no planning schema or workflow format. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Primary focus** | Mechanically extracts JS/TS functions and call graphs (with HOF and barrel-export unwrapping), JS/TS tests and Cucumber steps, Next.js App Router and Express-style routes (`router.use` mounts), and Prisma/decorator data models + field touches into a gitignored `.sourcespec/cache/graph.json`. Optionally ingests `.sourcespec/cache/runtime-edges.json` from browser BDD runs to link browser scenarios to observed server HTTP endpoints. |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Not owned (methodology-agnostic)** | Intentionally decoupled from proposal/planning workflows. Pair optionally with [SDD](sdd-skills.md), [OpenSpec](openspec.md), or ad-hoc specs. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Entry scoping & impact queries** | Provides `sourcespec list`, `sourcespec inspect <target>` (forward `Behavior → Code` or local neighbors), and `sourcespec impact <target>` (reverse `Code/Endpoint/Table.column → candidate Rules to recheck` with hub endpoint summarization). Zero manual catalog refresh at exit—the local cache auto-invalidates on file changes. |

## Current Strengths & Known Limits

### What works well (validated in benchmarks)

- **Zero committed catalog churn.** Moving from committed YAML inventories to a gitignored, hash-invalidated `.sourcespec/cache/graph.json` eliminated 100% of catalog diff noise and ID-reconciliation detours observed in Round 1.
- **High-signal reverse blast radius (`impact`) with hub summarization.** Querying `sourcespec impact ShelfEntry` or `sourcespec impact ReadSession.status` immediately surfaces candidate user-facing `Rule:` entries across features while summarizing noisy high-fan-out endpoints (like `GET /api/books`) unless `--all` is passed.
- **Cross-boundary browser BDD bridge.** Recording per-scenario observed HTTP requests in `.sourcespec/cache/runtime-edges.json` (merged by `feature` path on targeted runs) connects Playwright/Cucumber browser scenarios straight into server routes, functions, and Prisma columns with `[observed-runtime-http]` provenance.
- **Honest provenance and negative evidence.** Every edge reports its derivation (`[gherkin-match]`, `[static-http]`, `[observed-runtime-http]`, `[static]`), and output explicitly warns that "no mapped path" never proves code is unused or untested.
- **Clean independence from workflow skills.** `sourcespec init` initializes `.sourcespec/` and the cache only; `--skill` is opt-in and installs a single 26-line skill with zero SDD coupling.

### Current limitations

- **Stack scope (`0.1.0`).** Static extractors currently target TypeScript/JavaScript, Next.js App Router / Express-style HTTP routes, Prisma/decorator models, and Gherkin `.feature` suites. Other languages and ORMs require additional extractors.
- **Small-codebase ROI is modest.** On the ~3,200 LOC MyLibrary benchmark, adding SourceSpec to SDD (`$7.08`) cost `+$0.74` (`+11.7%`) more than SDD alone (`$6.34`) because direct file reads were already cheap on simple stories—though the agent wisely skipped SourceSpec on 6/9 stories and saw a net win on Story 07 (`-$0.13`, `-17` turns) and faster total active time (`139m 44s` vs. `148m 10s`). Its real payoff targets medium-to-large codebases with dense cross-feature coupling.
- **Runtime bridge requires harness opt-in.** Browser BDD frameworks must write `.sourcespec/cache/runtime-edges.json` in their Playwright/Cucumber hooks to gain `[observed-runtime-http]` links.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Built & tested hands-on:** Verified by its own 25-scenario Cucumber BDD suite (`cli/features/*.feature`) plus graph/site unit tests (`pnpm --dir cli test`) and released at `0.1.0`.
- **Standardized benchmarks ([`benchmarks/mylibrary-spec/RESULTS.md`](../../benchmarks/mylibrary-spec/RESULTS.md)):**
  - **Round 1 (early YAML-catalog prototype):** Exposed committed catalog bloat (4,664 lines of YAML for a ~2,200 LOC app) and `@utf16` ID reconciliation churn, driving the pivot to a local graph cache.
  - **Round 2 (graph cache + `inspect` / `impact` + standalone SDD pairing, `sdd-sourcespec-v3-sol62` on `gpt-6.2-sol` Medium):** **46/46 UAT**, **8/9 functional first-pass**, **0 regressions**, **55 Vitest + 88 Playwright BDD scenarios** (72 captured in `runtime-edges.json`), **`$7.08`** (`139m 44s`). Demonstrated selective `impact` payoff on deep cross-feature evolutions (Stories 07 and 09) while validating clean package independence from SDD.
