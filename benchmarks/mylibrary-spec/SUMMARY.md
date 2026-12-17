# MyLibrary Benchmark Summary

A multi-round comparison of AI coding workflows building the same full-stack web application (**MyLibrary**: React + Vite + Express + Prisma/SQLite) across **9 sequential user stories** (Stories 01–05 greenfield `v1.0`, followed by Stories 06–09 cross-cutting post-`v1.0` evolutions).

Every run started from the same minimal starter scaffold, used a fresh agent session per story (Pi harness, no subagents), answered clarifying questions strictly from [product-owner-answers.md](product-owner-answers.md), and was verified against an independent **46-test Playwright black-box acceptance suite** ([acceptance/](acceptance/)). Every run below ultimately passed **46/46 UAT**.

For full per-story transcripts, token breakdowns, and engineering notes, see [RESULTS.md](RESULTS.md).

---

## All 12 Published Benchmark Runs

### Round 1 — Guided PRD (`gpt-6.2-sol`, Medium Thinking)

_Original baseline run using the detailed, hint-rich [PRD.md](PRD.md) and early YAML-catalog SourceSpec prototype._

| Run (Public Repo) | Workflow / Approach | 1st-Pass (Repairs) | Turns / Active Time | API Cost | Final Own Suite | Notable Outcome |
| --- | --- | --- | ---: | ---: | --- | --- |
| [`mylibrary-bench-control-sol62`](https://github.com/TaylorHuston/mylibrary-bench-control-sol62) | Unguided prompting (Control) | 9/9 *(1 Vitest flake)* | 232 / 56m 14s | `$3.57` | 57 Vitest (0 browser) | Fastest baseline when specs include detailed implementation guidance; no living specs or UI tests. |
| [`mylibrary-bench-sourcespec-sol62`](https://github.com/TaylorHuston/mylibrary-bench-sourcespec-sol62) | Early SourceSpec (committed YAML catalogs) | 8/9 (1) | 510 / 115m 49s | `$7.75` | 5 Vitest + 71 Playwright BDD | **37% cheaper than OpenSpec** with full browser BDD, but exposed committed YAML catalog bloat (4,664 lines) and Story 07 silent scenario weakening. |
| [`mylibrary-bench-openspec-sol62`](https://github.com/TaylorHuston/mylibrary-bench-openspec-sol62) | [OpenSpec](https://github.com/Fission-AI/OpenSpec) | 7/9 (2) | 830 / 129m 03s | `$12.27` | 128 Vitest (0 browser) | Clean `specs/` vs. `changes/` split and crisp `design.md` rationale, but highest token/cost overhead and passive Markdown drift. |

---

### Round 2 — De-Hinted Behavioral PRD (`gpt-6.2-sol`, Medium Thinking)

_Stories rewritten purely as user-facing behavior (implementation hints stripped) to test how each workflow handles real-world ambiguity and cross-story evolution._

| Run (Public Repo) | Workflow / Approach | 1st-Pass (Repairs) | PO Qs | Turns / Active Time | API Cost | Final Prod LOC | Final Own Suite | Notable Outcome |
| --- | --- | --- | :---: | ---: | ---: | ---: | --- | --- |
| [`mylibrary-bench-control-r2-sol62`](https://github.com/TaylorHuston/mylibrary-bench-control-r2-sol62) | Unguided prompting (Control) | 7/9 (2) | 0/9 | 158 / 43m 47s | `$2.69` | 3,222 | 32 Vitest (0 browser) | Fastest & cheapest; zero specs, zero browser tests, zero PO checks. |
| [`mylibrary-bench-sdd-sol62`](https://github.com/TaylorHuston/mylibrary-bench-sdd-sol62) | **[SDD Skills](https://taylorhuston.me/sdd-skills/) (standalone)** | **6/9** *(8/9 func; 3)* | **9/9** | 481 / 148m 10s | **`$6.34`** | 3,484 | 44 Vitest + **81 Playwright BDD** | Lowest-cost full-BDD run (**-29% vs. OpenSpec**); solved Story 09 cold; 0 regressions, 0 scenario weakening. |
| [`mylibrary-bench-sdd-sourcespec-sol62`](https://github.com/TaylorHuston/mylibrary-bench-sdd-sourcespec-sol62) | **[SDD Skills](https://taylorhuston.me/sdd-skills/) + [SourceSpec CLI](https://taylorhuston.me/sourcespec-dev/)** | **6/9** *(8/9 func; 3)* | **9/9** | 555 / 139m 44s | `$7.08` | 3,235 | 55 Vitest + **88 Playwright BDD** | Same functional accuracy as SDD-only, 8.4m faster; `sourcespec impact` beat SDD-only on Story 07 (`-$0.13`, `-17t`). |
| [`mylibrary-bench-sourcespec-r2-sol62`](https://github.com/TaylorHuston/mylibrary-bench-sourcespec-r2-sol62) | SourceSpec graph-cache prototype (baseline skills) | 7/9 (2) | 8/9 | 415 / 123m 35s | `$6.90` | **2,889** | 33 Vitest + 85 Playwright BDD | Smallest prod codebase; retired committed YAML catalogs (-74% spec/workflow churn vs. Round 1); only 1st-pass on Story 07. |
| [`mylibrary-bench-sourcespec-r2-refined-sol62`](https://github.com/TaylorHuston/mylibrary-bench-sourcespec-r2-refined-sol62) | SourceSpec graph-cache prototype (refined BDD skills) | 7/9 (2) | 9/9 | 603 / 153m 03s | `$8.36` | 3,264 | 57 Vitest + 90 Playwright BDD | Richer suite (1,445 BDD steps), but redundant closeout re-runs and extra inner-loop runs added `+21%` cost on frontier model. |
| [`mylibrary-bench-openspec-r2-sol62`](https://github.com/TaylorHuston/mylibrary-bench-openspec-r2-sol62) | [OpenSpec](https://github.com/Fission-AI/OpenSpec) | 5/9 (4) | 1/9 | 573 / 119m 10s | `$8.96` | 3,648 | 107 Vitest (0 browser) | Highest cost & fewest 1st-pass stories in Round 2 (1/4 in Phase 2); backend-only tests missed UI regressions. |

> _Note on the two standalone SDD runs:_ Both had only **1 functional miss** across all 9 stories (Story 04 text-only review, **8/9 functional first-pass**); their other two repairs were identical UI/harness semantics mismatches (Story 02 delete-dialog ARIA role and Story 07 `Start Re-Read` button placed inside the main shelf `<form>`).

---

### Round 2 — Local Model (`qwen4:35b-a3b`, High Thinking via Ollama MLX, `$0.00` API Cost)

_Same de-hinted behavioral PRD running locally on a 64 GB Mac Studio (35B MoE, 3B active params)._

| Run (Public Repo) | Workflow / Approach | 1st-Pass (Repairs) | Regressions | PO Qs | Turns / Active Time | API Cost | Final Prod LOC | Final Own Suite | Notable Outcome |
| --- | --- | --- | :---: | :---: | ---: | ---: | ---: | --- | --- |
| [`mylibrary-bench-control-r2-qwen4`](https://github.com/TaylorHuston/mylibrary-bench-control-r2-qwen4) | Unguided prompting (Control) | 3/9 (7) | 1 *(S7→S5)* | 0/9 | 624 / 317m 50s | `$0.00` | 9,682 | 165 Vitest (0 browser) | Needed 7 repairs across 6 stories, broke Story 05 during Story 07, and generated the largest codebase. |
| [`mylibrary-bench-sourcespec-r2-qwen4`](https://github.com/TaylorHuston/mylibrary-bench-sourcespec-r2-qwen4) | SourceSpec graph-cache prototype (baseline skills) | 5/9 (4) | **0** | **9/9** | 1,055 / 575m 09s | `$0.00` | 7,235 | 9 Vitest + 163 Playwright BDD | Cut repairs from 7→4, 0 regressions, caught Story 09 DNF hold-out rule upfront; shared-DB BDD loops caused 8 compactions. |
| [`mylibrary-bench-sourcespec-r2-refined-qwen4`](https://github.com/TaylorHuston/mylibrary-bench-sourcespec-r2-refined-qwen4) | SourceSpec graph-cache prototype (refined BDD skills) | **6/9 (3)** | **0** | **9/9** | 1,037 / 586m 43s | `$0.00` | **6,019** | 138 Vitest + **161 Playwright BDD** | Best local accuracy (5 consecutive 1st-pass S2–S6), **-34% output tokens**, **-75% compactions (8→2)**, **38% smaller prod LOC than Control**. |

---

## What We Learned

1. **Structured BDD workflows do not beat blind prompting on small-app greenfield cost — they buy durability, alignment, and browser verification.**
   On a ~3,300 LOC app, unguided prompting (`$2.69`) is consistently the cheapest path to a green black-box run, at the cost of zero living specs, zero browser tests, and zero product-owner clarification. Among spec-driven workflows, **standalone SDD Skills (`$6.34`) was the lowest-cost full-BDD run recorded** — **29% cheaper than OpenSpec (`$8.96`)** while shipping 81 real-browser Playwright scenarios instead of backend-only unit tests.
2. **BDD Example Mapping + anti-weakening audits drove the biggest quality leap.**
   Stating explicit `old rule → new rule` deltas and **one concrete distinguishing example** wherever interpretations could diverge surfaced product ambiguities on **9/9 stories** and allowed both final SDD arms to pass **Story 09 cold on the first pass** (solving distinct-book rating math and DNF hold-out edge cases that tripped earlier runs). Pairing that with a `base..candidate` scenario-diff audit eliminated the silent test-weakening failure mode observed in Round 1 Story 07.
3. **Committed generated YAML catalogs hurt; derived local caches + independent packages won.**
   In Round 1, committed YAML function catalogs grew to 4,664 lines (74% anonymous callbacks) and caused painful closeout ID-reconciliation detours. Replacing them with a gitignored, hash-invalidated `.sourcespec/cache/graph.json` cut committed spec/workflow churn by **74%** and eliminated reconciliation friction entirely. Decoupling **[SDD Skills](https://taylorhuston.me/sdd-skills/)** (pure zero-CLI workflow skills) from **[SourceSpec](https://taylorhuston.me/sourcespec-dev/)** (standalone Behavior ↔ Code graph CLI) paid off empirically: small repos get SDD's full quality at `$6.34` without indexer overhead, while `sourcespec impact` adds targeted cross-feature blast-radius analysis on dense evolutions (Stories 07 and 09).
4. **Weaker / local models gain dramatically more from structure than frontier models.**
   On `qwen4:35b-a3b` (`$0.00` API cost), unguided Control stumbled into **3/9 first-pass**, **7 repairs**, a cross-story regression (Story 07 breaking Story 05), and 9,682 prod LOC. Under the refined BDD workflow, the exact same local model doubled first-pass accuracy to **6/9**, cut repairs to **3**, suffered **0 regressions**, shrank production code by **38%** (`6,019` LOC), and built **161 Playwright BDD scenarios** — while its turn/time overhead ratio shrank during Phase 2 evolution (`1.50×` turns / `1.47×` time).
5. **Small operational refinements matter a lot across models.**
   - **Order-independent `.feature` files + targeted runs + per-feature `runtime-edges.json` merges** slashed local-model output tokens by **34%** and compactions by **75%** (`8 → 2`).
   - **Verification reuse at closeout** (not re-running the entire Playwright suite when zero relevant files changed since the last full pass) prevented paying a `+21%` redundant-run penalty on fast frontier models.
   - **Hard physical repo isolation** (outside both the benchmark spec repo and macOS `/tmp`) is essential when benchmarking local models so agents cannot peek at sibling acceptance harnesses or lose untouched scaffold files during multi-day runs.
