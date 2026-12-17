# Story-Driven Development (`sdd-skills`)

Up: [Approaches](README.md)

- **Category:** Standalone BDD-First Agent Skill Workflow *(active, `0.14.0`)*
- **Links:** [GitHub (`TaylorHuston/sdd-skills`)](https://github.com/TaylorHuston/sdd-skills) · [One-page guide](https://taylorhuston.me/sdd-skills/)
- **Evidence basis:** **Built, evolved, and benchmarked end-to-end** against [`benchmarks/mylibrary-spec`](../../benchmarks/mylibrary-spec/)

## Overview

**Story-Driven Development (`sdd-skills`)** is a lightweight, BDD-first discovery and delivery workflow packaged as a **pure, zero-CLI, stack-agnostic skills repository** (9 portable Markdown skills installable via `npx skills add TaylorHuston/sdd-skills` or direct copy into `.agents/skills/`).

Earlier iterations packaged an 18-skill Node.js CLI with custom Markdown Epics, Epic/Story ID schemas, manual `implementedBy`/`verifiedBy` pointers, `tasks.md`, and `review.md`. Hands-on use and multi-round benchmarking exposed where that ceremony drifted and added cost. The current `0.14.0` design drops the CLI and parallel ledgers altogether: **executable Gherkin (`features/*.feature`) is Behavioral Truth**, Changes use **BDD Example Mapping**, technical risk briefs and discovery artifacts are optional, and closeout enforces an anti-weakening `base..candidate` diff audit.

SDD is **completely independent of [SourceSpec](sourcespec.md)** or any code-graph indexer. Single repositories need zero configuration; multi-repo or private-vault workspaces can optionally drop in one plain YAML map (`<workspace>/.sdd/ideas.yaml`) for bidirectional Idea ↔ Repo routing.

## Four Concerns Mapping

| Concern | Coverage | Notes |
| --- | --- | --- |
| **[1. Behavioral Truth](../02-Behavioral-Truth.md)** | **Primary (executable Gherkin)** | Repository-owned `features/*.feature` files using required canonical User Story framing (`As a / I want / So that`), explicit `Rule:` bounds, and independently runnable `Scenario:` blocks executed against real application boundaries. Zero custom ID schemas or code pointers inside specs. Optional repo-external discovery (`sdd-idea-brief`, `sdd-explore`, `sdd-prd`) stays explicitly planning-only. |
| **[2. Implementation Truth](../03-Implementation-Truth.md)** | **Intentionally external / optional** | SDD does not ship or require a code indexer. Small codebases rely on direct file/test inspection during optional risk briefs (`sdd-implementation`); larger codebases can optionally pair an independent tool such as [SourceSpec](sourcespec.md), [Serena](serena.md), or [SCIP](scip.md). Lasting architectural rationale lives in `docs/adrs/` (`sdd-adr`). |
| **[3. Change Proposals](../04-Change-Proposals.md)** | **Primary (`sdd-change` + `sdd-reconcile`)** | `sdd-change` reads current `.feature` files and drafts `change.md` using **BDD Example Mapping**: explicit `old rule → new rule` deltas, named preserved invariants, one concrete distinguishing example wherever two interpretations could diverge, and unresolved user-visible questions. On un-specced legacy code, situational `sdd-reconcile` separates intended baseline behavior from legacy bugs before proposing changes. |
| **[4. Change Execution](../05-Change-Execution.md)** | **Proportional guardrails, flexible interior** | Optional `sdd-implementation` captures `Risk → Failure mode → Check` and trade-off rationale without prescribing file-by-file `tasks.md` checklists. `sdd-behavior` enforces independently runnable specs and stops rather than weakening an unaffected failing scenario. `sdd-close` audits the full `base..candidate` diff for unapproved test weakening, reuses valid full-suite passes on unchanged candidates, and archives the Change. |

## What Worked & Observed Trade-offs

### What works well (validated in benchmarks)

- **Executable `.feature` specs as single Behavioral Truth.** Dropping passive Markdown Epics + manual file pointers eliminated spec-to-code drift and duplicate bookkeeping while producing full-stack browser BDD coverage (81 Playwright/Cucumber scenarios on MyLibrary) rather than backend-only unit tests.
- **BDD Example Mapping with distinguishing examples.** Naming explicit `old rule → new rule` deltas and concrete distinguishing examples surfaced cross-story edge cases to the product owner on **9/9 stories** and solved MyLibrary's hardest cross-story evolution (Story 09) on the first pass with zero regressions.
- **Anti-weakening closeout audit + verification reuse.** Auditing `base..candidate` diffs across pre-existing scenarios prevented silent test weakening across all 9 stories, while reusing unchanged full-suite runs avoided paying twice at closeout.
- **Pure portable skills, zero CLI overhead.** Removing the SDD CLI made the workflow stack-agnostic (no Node.js runtime requirement for Python/Go/Rust repos) and cut proposal + brief token cost by ~39% compared to heavier skill packs.

### Known trade-offs & limits

- **Higher cost than blind prompting on small codebases.** On the ~3,500 LOC MyLibrary benchmark (`gpt-6.2-sol` Medium), standalone SDD cost **`$6.34`** vs. **`$2.69`** for unguided prompting—paying for durable full-stack Playwright BDD suites, PO alignment, and archived change records—while still coming in **29% cheaper than OpenSpec (`$8.96`)**.
- **No built-in code-graph blast-radius tool.** On larger or deeply coupled repositories, SDD benefits from pairing with an independent Implementation Truth tool like [SourceSpec](sourcespec.md) during `sdd-implementation`.
- **Relies on real BDD runner setup.** Getting full value requires wiring a stack-appropriate Gherkin runner (`@cucumber/cucumber`, `behave`, `godog`, etc.) against real application boundaries.

## Basis of This Assessment (Docs vs. Hands-On Testing)

- **Built & tested hands-on:** Iterated across real applications and released at `0.14.0` as a standalone pure-skills repository.
- **Standardized benchmarks ([`benchmarks/mylibrary-spec/RESULTS.md`](../../benchmarks/mylibrary-spec/RESULTS.md)):**
  - **Standalone SDD (`sdd-v3-sol62`, `gpt-6.2-sol` Medium, Stories 01–09):** **46/46 UAT**, **8/9 functional first-pass** (6/9 strict with 2 UI/harness semantics fixes and 1 functional miss on Story 04), **0 regressions**, **0 scenario weakening**, **9/9 PO questions**, **44 Vitest + 81 Playwright BDD scenarios**, **`$6.34`** (lowest-cost full-BDD run recorded, **29% cheaper than OpenSpec's `$8.96`**).
  - **Paired with SourceSpec (`sdd-sourcespec-v3-sol62`):** **46/46 UAT**, identical functional accuracy (**8/9 functional first-pass**, 0 regressions), **55 Vitest + 88 Playwright BDD scenarios**, **`$7.08`** (`8.4m` faster wall-clock time; `sourcespec impact` improved Story 07 cost/turns).
