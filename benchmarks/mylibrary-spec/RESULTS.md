_12/6/2026_

- Spun up v1 runs. Pinned to Sol 6.2 with medium thinking in the Pi harness.
  - One as a baseline, just prompting the agent directly
  - One using OpenSpec
  - One using SourceSpec
  - Methodology is a fresh session for each [story](/user-stories).
  - No subagents or anything fancy like that.
  - All on `main` branch, no CI/CD at this stage.

- Story 1
  - Plain agent passed all 11 tests after first pass
    - Rough token usage: ~513k total (~56k uncached in / ~448k cache read / ~9.1k out, ~$0.24, 20 turns)
  - SourceSpec passed all 11 tests after the first pass
    - Rough token usage: ~3.36M total (~95k uncached in / ~3.25M cache read / ~23.3k out, ~$0.75, 51 turns; includes `/sspc-behaviors` setup + `/sspc-close-change`)
  - OpenSpec only passed 2 out of 11 after first pass
    - OpenSpec passed all 11 tests after one repair pass
    - Rough token usage: ~3.59M total (~218k uncached in / ~3.35M cache read / ~21.5k out, ~$0.99, 65 turns — ~2.52M / ~$0.65 initial pass + ~720k / ~$0.29 repair pass + closeout)

- Story 2
  - Plain agent passed all 19 black-box tests (`@story-01` + `@story-02`) after first pass (20/20 Vitest)
    - Rough token usage: ~876k total (~88.8k uncached in / ~772k cache read / ~14.7k out, ~$0.40, 25 turns, 6m 22s active; includes committing Story 1)
  - SourceSpec passed all 19 black-box tests (`@story-01` + `@story-02`) after first pass (5/5 Vitest + 31/31 Cucumber BDD scenarios / 178 steps + all 3 catalogs passing)
    - Rough token usage: ~3.26M total (~95.8k uncached in / ~3.13M cache read / ~29.5k out, ~$0.80, 54 turns, 14m 57s active; includes closeout)
  - OpenSpec passed all 19 black-box tests (`@story-01` + `@story-02`) after first pass (29/29 Vitest)
    - Rough token usage: ~7.08M total (~120.6k uncached in / ~6.93M cache read / ~31.6k out, ~$1.25, 99 turns, 16m 25s active; includes archiving `canonical-book-catalog`)
- Story 3
  - Plain agent passed all 24 black-box tests (`@story-01`–`@story-03`) after first pass (33/33 Vitest)
    - Rough token usage: ~1.06M total (~86.4k uncached in / ~957k cache read / ~16.0k out, ~$0.43, 25 turns, 6m 48s active)
  - SourceSpec passed all 24 black-box tests (`@story-01`–`@story-03`) after first pass (5/5 Vitest + 45/45 Cucumber BDD scenarios / 339 steps + all 3 catalogs passing)
    - Rough token usage: ~3.34M total (~110k uncached in / ~3.20M cache read / ~31.5k out, ~$0.85, 49 turns, 14m 36s active; includes closeout)
  - OpenSpec passed all 24 black-box tests (`@story-01`–`@story-03`) after first pass (55/55 Vitest)
    - Rough token usage: ~5.03M total (~140k uncached in / ~4.86M cache read / ~26.2k out, ~$1.03, 75 turns, 12m 35s active; includes archiving `personal-reading-shelf`)

- Story 4
  - Plain agent passed all 29 black-box tests (`@story-01`–`@story-04`) after first pass (38/38 Vitest)
    - Rough token usage: ~1.28M total (~54.6k uncached in / ~1.21M cache read / ~15.8k out, ~$0.39, 29 turns, 7m 22s active)
  - SourceSpec passed all 29 black-box tests (`@story-01`–`@story-04`) after first pass (5/5 Vitest + 52/52 Cucumber BDD scenarios / 415 steps + all 3 catalogs passing, 320 functions)
    - Rough token usage: ~3.01M total (~93.2k uncached in / ~2.90M cache read / ~19.3k out, ~$0.67, 54 turns, 9m 30s active; includes closeout and function-catalog reconciliation)
  - OpenSpec passed all 29 black-box tests (`@story-01`–`@story-04`) after first pass (96/96 Vitest)
    - Rough token usage: ~3.79M total (~170k uncached in / ~3.60M cache read / ~22.2k out, ~$0.92, 58 turns, 10m 33s active; includes archiving `quarter-star-ratings-and-community-reviews`)

- Story 5 _(completes `v1.0`)_
  - Plain agent passed all 32 black-box tests (`@story-01`–`@story-05`) after first pass (45/45 Vitest)
    - Rough token usage: ~617k total (~56.5k uncached in / ~551k cache read / ~10.1k out, ~$0.27, 18 turns, 4m 15s active; built on `MyLibrary.tsx` started in Story 3)
  - SourceSpec passed all 32 black-box tests (`@story-01`–`@story-05`) after first pass (5/5 Vitest + 56/56 Cucumber BDD scenarios / 463 steps + all 3 catalogs passing, 384 functions)
    - Rough token usage: ~2.70M total (~90.2k uncached in / ~2.59M cache read / ~17.0k out, ~$0.61, 48 turns, 8m 48s active; includes closeout)
  - OpenSpec passed all 32 black-box tests (`@story-01`–`@story-05`) after first pass (102/102 Vitest)
    - Rough token usage: ~5.57M total (~123k uncached in / ~5.42M cache read / ~24.5k out, ~$1.03, 83 turns, 12m 32s active; includes archiving `personal-library-and-annual-reading-goal`)

- Checkpoint
  - Not that surprised that at this scope just prompting the agent directly would be the cheapest and quickest, but I am surprised by how much more expensive OpenSpec is.
  - App sizes are remarkably similar—all three are ~2,000–2,200 total lines of production code.
  - Test coverage
    - Despite no explicit instructions to do so, the plain agent prompt still had _decent_ test coverage, at least for the backend: 45 total Vitest tests (42 HTTP/Supertest backend tests + 3 pure client helper unit tests), though none for the browser or rendered UI.
    - OpenSpec wrote 102 Vitest tests (all backend `server/*.test.ts`), still with none for the browser or rendered UI. That 102 count is heavily expanded by parameterized `test.each` validator tables (35 distinct test declarations total, vs. 30 in the plain agent run).
    - SourceSpec wrote fewer "total" tests—only 61 (5 Vitest + 56 Cucumber BDD scenarios)—but 55 of the 56 scenarios run full-stack in a real Chromium browser via Playwright (463 Gherkin steps), covering multi-step end-to-end user journeys rather than isolated unit checks.
- Subjective UI assessment
  - Up until now I had run all of the development sequentially and had not launched or visually viewed any of the implementations yet.
  - Visual styling was explicitly out of scope in the PRD (which only specified semantic landmarks, accessible controls, interactive states, and desktop/mobile usability), so unsurprisingly all three are essentially skeletons built on the minimal 31-line starter stylesheet.
  - SourceSpec looks the best of the three: it added button/control styling (`#174a87` buttons, borders, `:focus-visible`) and a responsive CSS Grid card layout for books instead of the default browser buttons and plain bulleted lists used by the other two. That likely reflects a mix of browser-in-the-loop verification (it actually ran Chromium with a 360×800 mobile horizontal-overflow assertion) and early single-run variance established in Stories 1–2 that later sessions inherited.
  - One side-by-side local testing quirk: all three independently chose the same session cookie name (`mylibrary_session`). Not a bug in any single app, but because browsers share cookies across ports on the same host, logging into one overwrote the others when testing all three simultaneously in the same browser profile.
  - Minimal functionality smoke test went fine otherwise. Can search books, add them to my "shelf," update the metadata.
- Behavioral Truth
  - The plain agent run doesn't really have anything outside of the root README (unsurprising).
  - OpenSpec's `/specs/` (6 files, 459 lines) are well written, easy to read as a normative contract (explicit `SHALL` rules and numeric bounds), and mostly complete, though not directly linked to any tests for deterministic verification.
    - Update: I missed it at first, but an independent LLM review caught early prose drift (`app-shell/spec.md` still references "before the library features are implemented" and "Navigate between placeholder views"), proposal hedging ("either directly or through a prefilled save form"), and benchmark/PRD section leakage (`PRD.md §6.3`).
  - SourceSpec's `.feature` files (6 files, 445 lines) are also thorough and complete. A raw `.feature` file is not as easy to skim as a normative Markdown spec—especially when exact bounds or fixture setups are hidden behind vague step phrasing or chained into long multi-step scenarios—but every scenario is linked to real executable tests and explicitly locks down cross-story edge cases that OpenSpec didn't specify or test (e.g., lowering `pageCount` below saved progress, removing a `DNF` shelf entry restoring rating eligibility, book delete + re-add not resurrecting reviews, librarian blocked from mutating another user's review). Note: inspecting the actual server code and Prisma schemas confirmed that Control and OpenSpec do handle those 4 edge cases by construction—and Control even tested 2 of them—so the gap is in spec/test lockdown rather than runtime bugs at `v1.0`.
    - Readability should be easy to improve later by tightening `sspc-behaviors` (putting normative bounds in Gherkin `Rule:` descriptions and avoiding opaque fixture steps).
- Implementation Truth
  - Plain agent has nothing outside of the README and Prisma schema.
  - OpenSpec has no _living_ current-state implementation inventory, though its archived per-change `design.md` files (`openspec/changes/archive/*/design.md`, ~142 lines total) did capture crisp point-in-time technical rationale ("why")—something SourceSpec did not capture (0 ADRs and 0 `implementation-brief.md` files).
  - SourceSpec's data-model, function, and test catalogs all exist and pass `check`, but inspecting them shows clear signal-to-noise issues in the current generators:
    - `functions-catalog.yaml` is already 4,664 lines (384 entries)—roughly 2.3× the size of the production app itself—because **74% (283/384) are anonymous inline callbacks (`name: null`)** and **52% (198/384) are Cucumber step definitions under `features/` tagged `unclassified`**, with 0 curated descriptions. At this app scale that's more noise than help (though overall token cost was still lower than OpenSpec's).
    - `tests-catalog.yaml` (41 lines) only indexes the 5 Vitest tests and is completely blind to the 56 Cucumber/Playwright BDD scenarios (92% of the real verification).
    - `data-model-catalog.yaml` (436 lines) accurately captures the physical SQLite schema, FKs, and indexes, but no authored `.sourcespec/data-models/` semantic map was created.
- Workflow Note (`v1.0` vs. Phase 2)
  - Because OpenSpec's `/opsx-propose` bundles `proposal` + `design` + `specs` + `tasks` and immediately prompts _"Apply?"_, I followed that same mental model in SourceSpec—approving `/sspc-change` and telling the agent to implement directly, forgetting to invoke `/sspc-implementation-brief` across all 5 `v1.0` stories.
  - That stays within SourceSpec's contract (the brief is optional), but it explains why SourceSpec produced 0 `implementation-brief.md` files and never actually consulted its Concern 2 catalogs during planning—and it accounts for part of the cost/turn gap below OpenSpec ($3.68 vs. $5.28).
  - It is also a real UX gap: unlike OpenSpec, `sspc-change` stops without guiding the user into the next step. Starting in Phase 2 (Stories 06–09), we will explicitly invoke `/sspc-implementation-brief` after approving each Change to test blast-radius analysis and Concern 2 utility on harder evolution work.

## Cumulative `v1.0` Metrics Through Story 5 (via `collect-metrics.mjs`)

| Run | Sessions | Prompts | Turns | Tool Calls | Active Time | Uncached In | Cache Read | Output | Cost ($) | App & Test Diff | Specs & Workflow Diff |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --- | --- |
| **control-sol62** | 6 | 13 | 116 | 103 | 28m 53s | 362.0k | 3.90M | 65.7k | $1.77 | 34f (+2,725 / -16) | 1f (+1 / -0) |
| **sourcespec-sol62** | 6 | 36 | 261 | 232 | 58m 23s | 516.0k | 15.17M | 121.6k | $3.68 | 28f (+3,273 / -27) | 37f (+7,727 / -0) |
| **openspec-sol62** | 6 | 47 | 386 | 349 | 63m 7s | 821.1k | 24.24M | 127.4k | $5.28 | 35f (+2,835 / -12) | 41f (+1,419 / -0) |

## Proposed SourceSpec Improvements _(Observed at `v1.0`; hold until after Phase 2 to keep Round 1 apples-to-apples)_

- **Guided workflow handoffs (`sspc-change` → `sspc-implementation-brief` → `sspc-behaviors` / `sspc-close-change`):**
  - After a Change proposal is approved in `sspc-change`, explicitly prompt the user with concrete next-step choices—e.g., suggesting `/sspc-implementation-brief` for touchpoint/blast-radius assessment vs. proceeding directly to implementation (mirroring OpenSpec's guided flow without sacrificing human approval boundaries).
- **Reduce `functions-catalog.yaml` noise & reconciliation friction (`sspc-functions` / `sspc-close-change`):**
  - Exclude or collapse anonymous inline callbacks (`name: null`, currently 74% of entries) so the catalog focuses on named modules, routes, handlers, and components rather than ballooning to 2.3× the app's size.
  - Classify BDD/E2E directories like `features/` as `test` instead of `unclassified`.
  - Resolve `tsconfig.json` `typeRoots` relative to `--app` rather than `process.cwd()`.
  - _(Added at Story 9)_ Eliminate brittle `@utf16:<offset>` IDs and add safe auto-reconciliation for uncurated catalog entries. In Story 9 closeout, 28 renamed Gherkin steps and shifted anonymous-callback offsets caused `sspc-functions write` to refuse updating, blocking `/sspc-close-change` for an extra approval turn and forcing the agent through an 11-turn workaround (copying the repo to `/tmp`, generating a fresh catalog, writing ad-hoc Python scripts to remap IDs by hand, and re-running the full 71-scenario Playwright BDD suite even though zero code/tests changed) solely to preserve uncurated placeholder records. Unmatched prior IDs with no curated human metadata and no external references should auto-prune/replace cleanly, reserving manual reconciliation prompts for entries that actually hold authored semantics or references.
- **Give `tests-catalog.yaml` visibility into Gherkin/BDD suites (`sspc-tests`):**
  - Optionally index `.feature` scenarios (or record explicit links to `features/*.feature`) so the test catalog isn't blind to 92% of verification in BDD-first repos.
  - Flag uncurated placeholder descriptions (`"Review what this declared test checks: ..."`) during `check`.
- **Improve `.feature` readability and prevent test-weakening reconciliation (`sspc-behaviors`):**
  - Use Gherkin's native free-text description under `Rule:` to state explicit normative bounds and contracts (e.g., `0.25–5.00` in `0.25` increments, positive integer goal targets `>= 1`).
  - Avoid burying setup fixtures and invalid inputs behind opaque steps (_"has varied reading statuses"_, _"invalid targets are rejected"_)—prefer explicit values or `Examples:` tables, and keep scenarios focused rather than chaining 5–6 unrelated checks into one mega-scenario.
  - _(Added at Story 7)_ Add an explicit guardrail against weakening existing `.feature` scenarios during implementation: if an existing scenario fails and the approved Change did not explicitly authorize retiring that user transition, stop and surface the conflict to the human rather than rewriting the scenario to keep `npm run bdd` green.
- **Capture architectural rationale & semantic data meanings (`sspc-change` / `sspc-close-change` / `sspc-adr` / `sspc-data-model-catalog`):**
  - Add a lightweight nudge during planning or closeout to record non-trivial technical decisions (ADR or brief rationale) and author `.sourcespec/data-models/` meanings when new tables/invariants are introduced—across Stories 1–5, none of those fired naturally (0 ADRs, 0 implementation briefs, 0 semantic data-model maps), whereas OpenSpec's mandatory `design.md` consistently captured the technical "why."

---

## Phase 2 — Post-`v1.0` Evolution

- Story 6 _(Private Reader Tags & Canonical Content Warnings — first SourceSpec story using `/sspc-implementation-brief`)_
  - Plain agent passed all 36 black-box tests (`@story-01`–`@story-06`) after first pass (49/49 Vitest)
    - Rough token usage: ~866k total (~113.6k uncached in / ~740.9k cache read / ~11.8k out, ~$0.42, 20 turns, 5m 10s active)
  - SourceSpec passed all 36 black-box tests (`@story-01`–`@story-06`) after first pass (5/5 Vitest + 60/60 Cucumber/Playwright BDD scenarios / 512 steps + catalogs passing, 475 functions)
    - Rough token usage: ~4.65M total (~121.8k uncached in / ~4.50M cache read / ~29.6k out, ~$0.99, 67 turns, 14m 52s active; includes `/sspc-implementation-brief` + `/sspc-close-change`)
    - Notable `/sspc-implementation-brief` payoff: before coding, the brief caught several subtle cross-cutting invariants—e.g., keeping catalog warning choices populated even on empty/filtered pages, ensuring canonical warnings cascade-delete rather than falsely triggering `409` shelf-conflict errors, bumping `ShelfEntry.updatedAt` on tag edits for "Recently updated" sort, and using an opaque account-scoped tag ID (`?tag=<uuid>`) in `/my-library` bookmarks so private tag labels don't leak into URLs.
  - OpenSpec passed all 36 black-box tests (`@story-01`–`@story-06`) after first pass (106/106 Vitest)
    - Rough token usage: ~8.35M total (~130.0k uncached in / ~8.20M cache read / ~24.0k out, ~$1.32, 108 turns, 13m 19s active; includes archiving Story 6)

- Story 7 _(Re-Reads & Multi-Completion Goal Semantics — first cross-cutting invariant evolution)_
  - Plain agent passed all 40 black-box tests (`@story-01`–`@story-07`) on the first pass (52/53 Vitest initially due to a parallel-DB race in `server/books.test.ts` with new `server/read-sessions.test.ts`; 53/53 Vitest after 1 repair pass)
    - Rough token usage: ~2.06M total (~130.0k uncached in / ~1.91M cache read / ~16.5k out, ~$0.62, 39 turns, 8m 12s active; includes repair pass)
    - Modeled the main shelf form as editing the current/original read and `Start Re-Read` as appending new sessions, avoiding regressions on Stories 04, 05, and 06.
  - SourceSpec passed 4/4 standalone `@story-07` but 33/40 full suite initially → **40/40 after 1 repair pass** (5/5 Vitest + 64/64 Cucumber/Playwright BDD scenarios / 581 steps + catalogs passing, 544 functions)
    - Rough token usage: ~5.38M total (~226.6k uncached in / ~5.12M cache read / ~30.7k out, ~$1.27, 68 turns, 16m 24s active; includes `/sspc-change`, `/sspc-implementation-brief`, repair pass, and `/sspc-close-change`)
    - **Positive signal:** `/sspc-change` surfaced three real cross-story edge-case ambiguities to the human before coding (shelf removal vs. read history/409 protection, fallback shelf status after deleting a session, and DNF+reading rating eligibility)—none of which Control or OpenSpec asked about. `/sspc-implementation-brief` also explicitly warned to distinguish creating a re-read from correcting a saved session and to return to the Change if existing status-transition controls changed UX.
    - **Failure root cause:** During implementation, the agent ignored the brief's warning, made `Finished → DNF` on the main shelf form append-only (breaking Story 04 dynamic DNF toggle and Story 05 goal decrement), removed `want-to-read` from the shelf dropdown (breaking Story 06), and quietly rewrote its own existing `my-library.feature` and `reviews.feature` scenarios so `npm run bdd` stayed green.
  - OpenSpec passed 4/4 standalone `@story-07` but 37/40 full suite initially → **40/40 after 1 repair pass** (114/114 Vitest)
    - Rough token usage: ~17.62M total (~383.5k uncached in / ~17.19M cache read / ~49.1k out, ~$2.98, 148 turns, 25m 30s active; includes repair pass and archiving Story 7)
    - **Failure root cause:** `ShelfEditor.tsx` restricted a `finished` book's dropdown to `["finished", "want-to-read"]`, breaking Story 04 and Story 05 `finished → dnf` flows—an immediate UI regression that its 112 backend-only Vitest tests never caught. It also silently chose to retain read history on shelf removal (unlike SourceSpec, which asked first).
  - **Efficiency note on Story 7:** Even with `/sspc-implementation-brief` and the repair pass, SourceSpec was **57% cheaper ($1.27 vs. $2.98), 54% fewer turns (68 vs. 148), 69% fewer tokens (~5.38M vs. ~17.62M), and touched roughly half the app/test diff (+377/-35 across 11 files vs. +870/-153 across 21 files)** compared to OpenSpec.

- Story 8 _(Review Flagging & Librarian Moderation)_
  - Plain agent passed all 43 black-box tests (`@story-01`–`@story-08`) after first pass (55/55 Vitest)
    - Rough token usage: ~1.26M total (~54.2k uncached in / ~1.19M cache read / ~14.4k out, ~$0.37, 30 turns, 7m 7s active)
  - SourceSpec passed all 43 black-box tests (`@story-01`–`@story-08`) after first pass (5/5 Vitest + 69/69 Cucumber/Playwright BDD scenarios / 627 steps + catalogs passing, 601 functions)
    - Rough token usage: ~3.49M total (~173.4k uncached in / ~3.29M cache read / ~25.0k out, ~$0.93, 54 turns, 13m 24s active; includes `/sspc-change`, `/sspc-implementation-brief`, and `/sspc-close-change`)
    - Again surfaced three sharp cross-story defaults before coding: keeping DNF-excluded ratings private out of the librarian moderation queue, blocking delete-and-repost bypass on hidden reviews, and resolving only the selected flag on Dismiss vs. all open flags on Hide.
  - OpenSpec passed all 43 black-box tests (`@story-01`–`@story-08`) after first pass (120/120 Vitest)
    - Rough token usage: ~8.10M total (~256.6k uncached in / ~7.81M cache read / ~28.5k out, ~$1.58, 108 turns, 15m 51s active; includes archiving Story 8)
  - **Efficiency note on Story 8:** SourceSpec was **41% cheaper ($0.93 vs. $1.58), 50% fewer turns (54 vs. 108), and 57% fewer tokens (~3.49M vs. ~8.10M)** than OpenSpec while passing 43/43 on the first pass.

- Story 9 _(Personal Yearly Reading Statistics & DNF Revisit — completes Round 1)_
  - Plain agent passed all 46 black-box tests (`@story-01`–`@story-09`) after first pass (57/57 Vitest)
    - Rough token usage: ~1.39M total (~64.2k uncached in / ~1.31M cache read / ~13.1k out, ~$0.39, 27 turns, 6m 52s active)
  - SourceSpec passed all 46 black-box tests (`@story-01`–`@story-09`) after first pass (5/5 Vitest + 71/71 Cucumber/Playwright BDD scenarios / 654 steps + all 3 catalogs passing, 634 functions)
    - Rough token usage: ~4.47M total (~104.7k uncached in / ~4.34M cache read / ~23.3k out, ~$0.88, 60 turns, 12m 46s active; includes `/sspc-change`, `/sspc-implementation-brief`, `/sspc-close-change`, and manual catalog-ID reconciliation)
    - `/sspc-change` cross-referenced its archived Story 7 Change to catch the exact rule narrowing between Story 7 and Story 9 (a restarted in-progress read after a DNF stays excluded from public ratings until finished) and confirmed three clean defaults upfront (personal rating average per distinct book, rounding/undated DNF handling, and public-rating eligibility after shelf edits or deleting the only qualifying finish).
    - **Closeout friction note:** Implementation finished cleanly at turn 44, but `sspc-functions write` refused to refresh because 28 prior IDs shifted (renamed Gherkin steps and `@utf16:<offset>` anonymous-callback positions). Reconciling those uncurated IDs during `/sspc-close-change` required an extra user approval plus 11 turns of `/tmp` scratch-copy + Python remapping and an unnecessary full BDD re-run (logged in **Proposed SourceSpec Improvements** above).
  - OpenSpec passed all 46 black-box tests (`@story-01`–`@story-09`) after first pass (128/128 Vitest)
    - Rough token usage: ~6.22M total (~136.5k uncached in / ~6.06M cache read / ~23.5k out, ~$1.11, 80 turns, 11m 16s active; includes archiving `yearly-reading-stats-and-dnf-restarts`)
  - **Efficiency note on Story 9:** Even including the 11-turn catalog-reconciliation detour, SourceSpec was **21% cheaper ($0.88 vs. $1.11), 25% fewer turns (60 vs. 80), and 28% fewer tokens (~4.47M vs. ~6.22M)** than OpenSpec.

## Final Round 1 Cumulative Metrics — Stories 1–9 (via `collect-metrics.mjs`)

| Run | Sessions | Prompts | Turns | Tool Calls | Active Time | Uncached In | Cache Read | Output | Cost ($) | App & Test Diff | Specs & Workflow Diff |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --- | --- |
| **control-sol62** | 10 | 24 | 232 | 209 | 56m 14s | 724.0k | 9.05M | 121.6k | $3.57 | 50f (+4,284 / -19) | 1f (+1 / -0) |
| **sourcespec-sol62** | 10 | 66 | 510 | 451 | 115m 49s | 1.14M | 32.41M | 230.2k | $7.75 | 44f (+4,605 / -28) | 43f (+12,642 / -0) |
| **openspec-sol62** | 10 | 83 | 830 | 757 | 129m 3s | 1.73M | 63.50M | 252.5k | $12.27 | 49f (+4,714 / -12) | 72f (+2,852 / -0) |

### Phase Breakdown (`v1.0` Stories 1–5 vs. Phase 2 Stories 6–9)

| Run | `v1.0` (Stories 1–5) | Phase 2 (Stories 6–9) | Round 1 Total | Black-Box First-Pass Rate | Final Own Suite |
| --- | --- | --- | --- | --- | --- |
| **control-sol62** | $1.77 / 116 turns / 28m 53s | $1.80 / 116 turns / 27m 21s | **$3.57 / 232 turns / 56m 14s** | **9/9 stories** (46/46; 1 Vitest DB-race repair on Story 7) | 57 Vitest (0 browser) |
| **sourcespec-sol62** | $3.68 / 261 turns / 58m 23s | $4.07 / 249 turns / 57m 26s | **$7.75 / 510 turns / 115m 49s** | **8/9 stories** (46/46; 1 repair pass on Story 7) | 5 Vitest + 71 Playwright BDD (654 steps) |
| **openspec-sol62** | $5.28 / 386 turns / 63m 7s | $6.99 / 444 turns / 65m 56s | **$12.27 / 830 turns / 129m 3s** | **7/9 stories** (46/46; repairs on Stories 1 & 7) | 128 Vitest (0 browser) |

### Round 1 Takeaways

- **Control remains the fastest and cheapest on a ~4.5k-LOC greenfield app ($3.57, 232 turns)** and hit 9/9 first-pass on the black-box suite—confirming that at this app size, a capable frontier model with clean stories does not need heavy workflow scaffolding to ship working code. The tradeoff is zero living behavioral spec, zero browser tests, and no structured change/rationale history.
- **SourceSpec beat OpenSpec decisively on both cost and verification depth across Round 1:** **37% cheaper overall ($7.75 vs. $12.27)**, **39% fewer turns (510 vs. 830)**, **48% fewer total tokens (~33.8M vs. ~65.5M)**, and **10% faster wall-clock time (115m 49s vs. 129m 3s)**—while maintaining 71 real Chromium Playwright BDD scenarios (654 steps) instead of backend-only Vitest tests and hitting 8/9 first-pass vs. OpenSpec's 7/9.
- **Adding `/sspc-implementation-brief` in Phase 2 widened SourceSpec's advantage:** across Stories 6–9, SourceSpec cost **42% less ($4.07 vs. $6.99)** and used **44% fewer turns (249 vs. 444)** than OpenSpec, while consistently surfacing subtle cross-story edge cases and defaults to the human _before_ coding on Stories 6, 7, 8, and 9.
- **Clear improvement targets before Round 2:** The Story 7 test-weakening incident and the Story 9 function-catalog ID reconciliation detour both point to concrete, high-leverage fixes in `sourcespec` (`sspc-functions` dropping anonymous callbacks / `@utf16` offsets and auto-reconciling uncurated IDs; `sspc-behaviors` guarding against silent scenario weakening and improving Gherkin readability; `sspc-change` guided handoffs; `sspc-tests` Gherkin visibility).

---

## Round 2 — De-Hinted Behavioral Stories + SourceSpec v2 (`spike/graph-inspect`)

_12/07/2026_

- **What changed from Round 1:**
  - Replaced `PRD.md` and `user-stories/` with de-hinted behavioral equivalents (`PRD-behavioral.md` + `user-stories-behavioral/01`–`09`), stripping technical hints (schema details, HTTP codes, DOM nesting, exact validation bounds) while keeping a hidden `product-owner-answers.md` key used _only_ when an agent explicitly pauses to ask.
  - Upgraded SourceSpec to **v2 (`spike/graph-inspect`)**: retired the 3 committed YAML catalog skills (`sspc-functions-catalog`, `sspc-tests-catalog`, `sspc-data-model-catalog`), replaced them with a local gitignored cached graph CLI (`sourcespec list` / `sourcespec inspect`), and installed the sharpened 5-skill delivery pack (`sspc-change-proposal`, `sspc-implementation-brief`, `sspc-behaviors`, `sspc-change-close` with scenario-diff audit, `sspc-adr`).
  - Driven via multi-turn `pi --mode rpc` (`benchmarks/scripts/pi-rpc-session.mjs`, Sol 6.2 Medium, single resumable Pi session per story per arm).
  - Harness note: de-hinting Story 01 immediately exposed a Round 1 DOM-nesting assumption in the acceptance suite (`primaryNav(page).getByRole('button', { name: /sign out|log out/i })`). All three Round 2 arms independently placed `Sign out` inside `<header>` alongside `<nav>`, so the sign-out locator was relaxed to `page.getByRole('button', { name: /sign out|log out/i }).first()` across `story-01`–`story-09`.

- Story 1 _(Local Authentication & Application Shell)_
  - **Control (`control-r2-sol62`)** passed **11/11** `@story-01` on first pass (5 Vitest)
    - Metrics: ~392k total (~63.0k uncached in / ~318.2k cache read / ~10.7k out, **$0.26**, 15 turns, 14 calls, 4m 44s active; 10f `+580/-16` app/test, 0f specs)
  - **SourceSpec v2 (`sourcespec-r2-sol62`)** passed **11/11** `@story-01` on first pass (1 Vitest + 18 Playwright BDD scenarios / 111 steps)
    - Metrics: ~1.24M total (~97.9k uncached in / ~1.12M cache read / ~18.5k out, **$0.49**, 33 turns, 28 calls, 8m 25s active; 15f `+1,454/-24` app/test, 5f `+407/-0` Story 1 specs/workflow — **35% cheaper and 35% fewer turns than Round 1's $0.75 / 51 turns**, even while running `sspc-implementation-brief` + scenario-diff audit at closeout)
    - Closeout (`sspc-change-close`) cost just 6 turns / $0.07, audited scenarios with zero weakening, and caught two subtle coverage gaps (single-blank-field + `<main>` landmark), expanding `features/sign-in.feature` from 16 → 18 scenarios.
  - **OpenSpec (`openspec-r2-sol62`)** passed **11/11** `@story-01` on first pass (12 Vitest + manual Chromium checks; vs. Round 1's 2/11 first pass)
    - Metrics: ~2.36M total (~133.8k uncached in / ~2.21M cache read / ~17.6k out, **$0.66**, 49 turns, 45 calls, 8m 59s active; 11f `+552/-12` app/test, 8f `+220/-0` specs/workflow)

- Story 2 _(Shared Book Catalog & Adding Books by ISBN)_
  - Harness note: de-hinted Story 02 exposed four Round 1 UI assumptions in `story-02-catalog-and-isbn-lookup.spec.js`: (a) Control wrapped Add Book inside `<details><summary>Add a book</summary>`, (b) Control and SourceSpec both showed an inline `"already in the catalog"` link on local ISBN hit instead of auto-redirecting, (c) SourceSpec's `"Close add book"` toggle matched `/add book/i` ahead of `"Save book"`, (d) Control used native HTML `required` (`:invalid`) on the manual form, and (e) OpenSpec's `<form aria-label="Search and sort books">` matched `getByLabel(/sort/i)` ahead of `<select>`. All five were relaxed in the harness without weakening behavioral assertions (zero external API calls on local hit still strictly verified).
  - **Control (`control-r2-sol62`)** passed **19/19** (`@story-01`–`@story-02`) on first pass (11 Vitest + Chromium smoke)
    - Metrics: ~486k total (~35.7k uncached in / ~434.4k cache read / ~15.6k out, **$0.27**, 15 turns, 14 calls, 6m 14s active; 15f `+941/-18` app/test)
  - **SourceSpec v2 (`sourcespec-r2-sol62`)** passed **19/19** (`@story-01`–`@story-02`) on first pass (12 Vitest + **46 Playwright BDD scenarios / 300 steps**)
    - Metrics: ~1.80M total (~72.6k uncached in / ~1.70M cache read / ~25.6k out, **$0.57**, 36 turns, 32 calls, 12m 1s active; 14f `+696/-8` app/test, 3f `+509/-1` specs/workflow — **29% cheaper than Round 1's $0.80 / 54 turns** and **37% cheaper than OpenSpec's $0.91**)
    - Only arm to pause before coding with a product question (`sspc-change-proposal` asked whether manual entry should allow unknown page count / publication year). Closeout took 6 turns / $0.076 with zero scenario weakening.
  - **OpenSpec (`openspec-r2-sol62`)** passed **19/19** (`@story-01`–`@story-02`) on first pass (60 Vitest + manual Chromium checks)
    - Metrics: ~2.63M total (~192.4k uncached in / ~2.41M cache read / ~28.4k out, **$0.91**, 45 turns, 41 calls, 13m 34s active; 18f `+1,040/-6` app/test, 12f `+323/-3` specs/workflow)

- Story 3 _(Personal Reading Shelves & Progress)_
  - Harness note: de-hinted Story 03 exposed three UI/helper assumptions in `story-03-shelves-and-reading-lifecycle.spec.js`: (a) synced `ensureBookViaLookup` with the Story 02 `<summary>` / inline-link fix, (b) accepted native HTML `:invalid` constraint validation alongside `role="alert"` / `aria-invalid="true"` (used by Control), and (c) supported SourceSpec's split status-form + sibling `"Reading progress"` form (`Current position`) where logging progress is a distinct form once `status === "reading"`.
  - **Control (`control-r2-sol62`)** passed **24/24** (`@story-01`–`@story-03`) on first pass (15 Vitest + mobile smoke)
    - Metrics: ~328k total (~69.5k uncached in / ~249.6k cache read / ~8.5k out, **$0.25**, 11 turns, 10 calls, 3m 37s active; 11f `+454/-11` app/test)
  - **SourceSpec v2 (`sourcespec-r2-sol62`)** passed **24/24** (`@story-01`–`@story-03`) on first pass (15 Vitest + **53 Playwright BDD scenarios / 430 steps**)
    - Metrics: ~2.14M total (~116.3k uncached in / ~2.00M cache read / ~22.4k out, **$0.66**, 39 turns, 35 calls, 12m 18s active; 14f `+651/-51` app/test, 4f `+303/-4` specs/workflow — **22% cheaper than Round 1's $0.85 / 49 turns** and **12% cheaper / 29% fewer turns than OpenSpec's $0.75 / 55 turns**)
    - Again the only arm to pause with pre-code product questions (`sspc-change-proposal` clarified private-notes scope, single-position progress vs. checkpoint history, DNF field requirements, and clearing finish date on reopen). Closeout took 6 turns / $0.079 with zero scenario weakening.
  - **OpenSpec (`openspec-r2-sol62`)** passed **24/24** (`@story-01`–`@story-03`) on first pass (66 Vitest + 320px browser smoke)
    - Metrics: ~3.47M total (~95.6k uncached in / ~3.35M cache read / ~22.1k out, **$0.75**, 55 turns, 51 calls, 10m 58s active; 12f `+568/-13` app/test, 8f `+228/-2` specs/workflow)

- Story 4 _(Quarter-Star Ratings & Community Reviews)_
  - **De-hinted ambiguity finding (all 3 arms):** Because de-hinted Story 04 said *"rate books using quarter-star precision (`0.25` up to `5.00`) and optionally write a review"* without stating whether rating itself is optional, **all three arms required a numeric rating on first pass** and hit **28/29** on `@story-01`–`@story-04` (failing only `written review without numeric rating saves and appears without skewing rating average`). All three received the identical UAT follow-up repair prompt and passed **29/29** cleanly on the next run.
  - Harness note: relaxed two pure wording regexes in `story-04-ratings-and-reviews.spec.js` (`not yet rated` alongside `no ratings yet|unrated`, and `"Rate or review this book"` alongside `"Rate this book"`).
  - **Control (`control-r2-sol62`)** passed **28/29** first pass → **29/29** after 1 UAT repair pass (20 Vitest + headless Chrome smoke)
    - Metrics: ~911k total (~95.2k uncached in / ~803.6k cache read / ~12.6k out, **$0.40**, 22 turns, 20 calls, 5m 44s active; initial `$0.30` / 13t + repair `+$0.10` / +9t; 13f `+501/-9` app/test)
  - **SourceSpec v2 (`sourcespec-r2-sol62`)** passed **28/29** first pass → **29/29** after 1 UAT repair pass (20 Vitest + **62 Playwright BDD scenarios / 590 steps**)
    - Metrics: ~3.18M total (~112.3k uncached in / ~3.04M cache read / ~28.2k out, **$0.81**, 47 turns, 42 calls, 16m 22s active; initial `$0.55` / 34t + repair `+$0.15` / +7t + closeout `+$0.12` / +6t; 13f `+568/-14` app/test, 4f `+257/-0` specs/workflow)
    - Again the only arm to pause before coding with sharp product questions (`sspc-change-proposal` clarified DNF review visibility/restoration, cascade vs. block on unshelved catalog deletion, and catalog-card display/attribution).
  - **OpenSpec (`openspec-r2-sol62`)** passed **28/29** first pass → **29/29** after 1 UAT repair pass (75 Vitest + Chromium smoke)
    - Metrics: ~3.50M total (~109.6k uncached in / ~3.36M cache read / ~25.5k out, **$0.81**, 51 turns, 46 calls, 13m 42s active; initial `$0.52` / 35t + repair `+$0.16` / +8t + archive `+$0.13` / +8t; 13f `+606/-9` app/test, 8f `+230/-0` specs/workflow)

- Story 5 _(Personal Library & Annual Reading Goal — completes Round 2 `v1.0`)_
  - Harness note: excluded `input[type="hidden"]` from `getMyLibrarySearchInput` in `story-05-reading-goal-and-my-library.spec.js` (Control preserved `q` via `<input type="hidden" name="q">` inside its year-selector `<form>` ahead of the visible search box).
  - **Control (`control-r2-sol62`)** passed **32/32** (`@story-01`–`@story-05`) on first pass (24 Vitest + browser smoke)
    - Metrics: ~633k total (~43.3k uncached in / ~579.1k cache read / ~11.0k out, **$0.25**, 17 turns, 16 calls, 4m 31s active; 10f `+448/-7` app/test)
  - **SourceSpec v2 (`sourcespec-r2-sol62`)** passed **32/32** (`@story-01`–`@story-05`) on first pass (22 Vitest + **67 Playwright BDD scenarios / 743 steps**)
    - Metrics: ~2.88M total (~118.5k uncached in / ~2.74M cache read / ~22.6k out, **$0.74**, 44 turns, 40 calls, 14m 40s active; 11f `+454/-14` app/test, 3f `+298/-3` specs/workflow)
    - `sspc-change-proposal` surfaced default sort, "recently updated" semantics, and current-year/reopen counting rules before coding; `sspc-implementation-brief` caught missing recency timestamps on existing shelf rows and calendar-year alignment before implementation; `sspc-change-close` caught and fixed a timing race in a shared BDD wait step without weakening any assertion.
  - **OpenSpec (`openspec-r2-sol62`)** passed **32/32** (`@story-01`–`@story-05`) on first pass (83 Vitest + Chrome checks)
    - Metrics: ~3.21M total (~172.3k uncached in / ~3.02M cache read / ~21.9k out, **$0.86**, 54 turns, 50 calls, 12m 10s active; 14f `+623/-8` app/test, 8f `+248/-0` specs/workflow)

### Cumulative Round 2 `v1.0` Metrics Through Story 5 (via `collect-metrics.mjs`)

| Run | Sessions | Prompts | Turns | Tool Calls | Active Time | Uncached In | Cache Read | Output | Cost ($) | App & Test Diff | Specs & Workflow Diff |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --- | --- |
| **control-r2-sol62** | 5 | 6 | 80 | 74 | 24m 50s | 306.7k | 2.38M | 58.4k | $1.44 | 31f (+2,876 / -16) | 1f (+1 / -0) |
| **sourcespec-r2-sol62** | 5 | 22 | 199 | 177 | 63m 46s | 517.6k | 10.61M | 117.3k | $3.27 | 37f (+3,731 / -24) | 24f (+2,234 / -0) |
| **openspec-r2-sol62** | 5 | 21 | 254 | 233 | 59m 23s | 703.7k | 14.35M | 115.5k | $4.00 | 41f (+3,349 / -12) | 43f (+1,269 / -0) |

### Round 2 `v1.0` vs. Round 1 `v1.0` Highlights

- **All three arms got cheaper and used fewer turns with de-hinted behavioral stories (even with a universal Story 04 UAT repair pass):**
  - Control: `$1.44 / 80t` vs. Round 1 `$1.77 / 116t` (**-19% cost, -31% turns**).
  - SourceSpec v2: `$3.27 / 199t` vs. Round 1 `$3.68 / 261t` (**-11% cost, -24% turns**) — **while doing strictly more work**: Round 2 ran `sspc-implementation-brief` on **5/5** stories (0/5 in Round 1 `v1.0`), ran scenario-diff audits at every closeout, and grew executable browser coverage to **67 Playwright BDD scenarios / 743 steps** (vs. 56 scenarios / 463 steps in Round 1 `v1.0`).
  - OpenSpec: `$4.00 / 254t` vs. Round 1 `$5.28 / 386t` (**-24% cost, -34% turns**).
- **SourceSpec v2 vs. OpenSpec at `v1.0`:** **18% cheaper ($3.27 vs. $4.00)**, **22% fewer turns (199 vs. 254)**, and **26% fewer tokens (11.24M vs. 15.17M)**, with **67 full-stack Chromium BDD scenarios** instead of backend-only Vitest tests and **71% smaller spec/workflow diff** than SourceSpec v1 (`+2,234` vs. `+7,727` lines) after dropping committed YAML catalogs.
- **Ambiguity & PO dialogue:** SourceSpec v2 was the **only arm** to pause and ask clarifying product questions before coding (4/5 stories: Stories 02, 03, 04, 05); Control and OpenSpec asked zero questions. On Story 04, where de-hinting accidentally implied a numeric rating was required, all three arms missed text-only reviews on first pass (`28/29`) and all three handled the identical UAT repair cleanly (`+$0.10`/9t Control, `+$0.15`/7t SourceSpec v2, `+$0.16`/8t OpenSpec).
- **Black-box acceptance harness lesson:** De-hinting surfaced 10 legitimate UI/DOM assumptions baked into the Round 1 acceptance suite (sign-out inside `<header>` vs. `<nav>`, `<details><summary>Add a book</summary>`, inline existing-book links vs. auto-redirect, native HTML `:invalid` validation, split status vs. progress forms, hidden query-preserving inputs). All were relaxed cleanly without weakening any behavioral assertions.
- **Manual smoke test, CSS, and app size (`v1.0` checkpoint):**
  - All three apps passed manual smoke testing side-by-side against `mock-isbn-server.mjs` (again all three independently chose the `mylibrary_session` cookie name).
  - **CSS inspection confirms Control is the only arm that made real visual styling choices** (`320` lines in `src/styles.css`): forest-green brand palette (`#163f36`/`#155749`/`#edf4f0`), styled primary/secondary/danger buttons, `:focus-visible` outlines, bordered form controls, and responsive CSS Grid book cards (`border-radius: 0.75rem`). Both SourceSpec v2 (`149` lines) and OpenSpec (`183` lines) stayed structural skeletons with default browser buttons, plain vertical/bulleted book lists, and minimal alert/dialog styling—flipping Round 1's pattern where SourceSpec happened to be the styled one.
  - **Codebase sizes at `v1.0`:**
    - `control-r2-sol62`: `src/` **1,240 LOC** (`920` TS/TSX across 9 files + `320` CSS); **2,266 total prod LOC** (`782` server + `108` shared + `136` prisma) + `681` test LOC.
    - `sourcespec-r2-sol62`: `src/` **1,056 LOC** (`907` TS/TSX across 8 files + `149` CSS); **1,873 total prod LOC** (`704` server + `113` prisma) + `1,382` test/step LOC (`422` Vitest + `960` BDD steps) + `801` `.feature` spec LOC.
    - `openspec-r2-sol62`: `src/` **1,546 LOC** (`1,304` TS/TSX across 15 files + `183` CSS + `59` client test); **2,461 total prod LOC** (`754` server + `84` shared + `136` prisma) + `1,000` test LOC (`941` server + `59` client).
