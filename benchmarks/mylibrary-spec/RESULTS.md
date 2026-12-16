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

### Round 2 Phase 2 — Post-`v1.0` Evolution

- Story 6 _(Personal Reader Tags & Canonical Content Warnings)_
  - Harness note: fixed four edge cases in `story-06-reader-tags-and-content-warnings.spec.js`: (a) strip child `<button>` text in `countVisibleWordOccurrences` so `<span>Cozy</span><button>Remove</button>` doesn't become `"CozyRemove"`, (b) confirm `<dialog>` modals when removing a tag/warning (used by Control), (c) run the cross-user tag mutation check on *Dune* (`9780441172719`, unshelved by `reader2`) instead of *The Odyssey* (which Story 03 already shelved for `reader2`), and (d) accept HTTP `409 Conflict` alongside `400/403/404/422` when rejecting unshelved tagging (used by SourceSpec v2).
  - **Control (`control-r2-sol62`)** passed **36/36** (`@story-01`–`@story-06`) on first pass (26 Vitest + headless Chrome smoke)
    - Metrics: ~1.23M total (~109.8k uncached in / ~1.11M cache read / ~14.7k out, **$0.48**, 26 turns, 25 calls, 6m 31s active; 19f `+437/-29` app/test)
  - **SourceSpec v2 (`sourcespec-r2-sol62`)** passed **36/36** (`@story-01`–`@story-06`) on first pass (24 Vitest + **71 Playwright BDD scenarios / 852 steps**)
    - Metrics: ~3.17M total (~112.5k uncached in / ~3.03M cache read / ~24.9k out, **$0.78**, 47 turns, 43 calls, 11m 50s active; 12f `+516/-21` app/test, 4f `+271/-0` specs/workflow — **22% cheaper and 30% fewer turns than Round 1's $0.99 / 67 turns**, and cheaper than OpenSpec's $0.80)
    - `sspc-change-proposal` clarified freeform librarian warning labels and cross-account private tag bookmark behavior before coding; closeout audit confirmed all 17 pre-existing behavior/test files remained byte-for-byte intact.
  - **OpenSpec (`openspec-r2-sol62`)** passed **36/36** (`@story-01`–`@story-06`) on first pass (88 Vitest + Chromium checks)
    - Metrics: ~3.01M total (~149.3k uncached in / ~2.84M cache read / ~21.4k out, **$0.80**, 45 turns, 41 calls, 9m 38s active; 18f `+519/-45` app/test, 12f `+278/-4` specs/workflow — down from Round 1's $1.32 / 108 turns)

- Story 7 _(Re-Reads & Multi-Completion Goal Semantics — signature Round 2 divergence!)_
  - Harness note: updated `story-07-rereads-and-goal-semantics.spec.js` to accept locale-formatted completion dates (`11/10/2025` alongside ISO `2025-11-10`, used by Control) and `"Start a re-read"` button text.
  - **Headline finding:** **SourceSpec v2 was the ONLY arm to pass 40/40 on the first pass** (zero regressions, zero repairs — vs. Round 1 SourceSpec v1's 33/40!). During `sspc-change-proposal`, it paused and asked three exact cross-story questions before coding—including whether a DNF re-read should exclude a reader's rating—allowing the PO to steer it to the intended rule (*retained prior finish keeps rating eligible*) upfront. Its `sspc-implementation-brief` also flagged a subtle client refresh bug (deleting the last finish changes rating eligibility without changing DNF status), and `sspc-change-close` confirmed all 71 prior BDD scenarios remained untouched. Both Control (`39/40`) and OpenSpec (`37/40`) skipped asking questions and guessed wrong on DNF re-read rating eligibility (and OpenSpec also omitted a completion-date input on `Finished`, making multi-year finishes impossible in the UI).
  - **Control (`control-r2-sol62`)** passed **39/40** first pass → **40/40** after 1 UAT repair pass (28 Vitest)
    - Metrics: ~922k total (~50.4k uncached in / ~860.4k cache read / ~11.7k out, **$0.30**, 23 turns, 21 calls, 5m 13s active; initial `$0.24` / 16t + repair `+$0.07` / +7t; 12f `+361/-64` app/test)
  - **SourceSpec v2 (`sourcespec-r2-sol62`)** passed **40/40** (`@story-01`–`@story-07`) **on first pass** (26 Vitest + **76 Playwright BDD scenarios / 962 steps**)
    - Metrics: ~4.12M total (~120.6k uncached in / ~3.97M cache read / ~30.3k out, **$0.94**, 51 turns, 47 calls, 15m 40s active; 10f `+513/-58` app/test, 4f `+261/-21` specs/workflow — **43% cheaper and 51% fewer turns than OpenSpec's $1.66 / 104 turns**, and **26% cheaper than Round 1 SourceSpec v1's $1.27 / 68 turns**)
  - **OpenSpec (`openspec-r2-sol62`)** passed **37/40** first pass → **40/40** after 1 UAT repair pass (95 Vitest + Chromium smoke)
    - Metrics: ~9.53M total (~136.5k uncached in / ~9.35M cache read / ~45.4k out, **$1.66**, 104 turns, 99 calls, 22m 9s active; initial `$1.11` / 76t + repair `+$0.35` / +17t + archive `+$0.20` / +11t; 19f `+741/-190` app/test, 10f `+330/-26` specs/workflow)

- Story 8 _(Review Flagging & Librarian Moderation)_
  - Harness note: updated `story-08-review-flagging-and-moderation.spec.js` to support `<summary>Flag this review</summary>`, `"3 out of 5 stars"` / `"5 out of 5 stars"` formatting, and HTTP `409` alongside `400/403` for self-flagging (used by OpenSpec), and added a short render wait in `story-06`'s `applyCatalogExcludeWarning`.
  - **Control (`control-r2-sol62`)** passed **43/43** (`@story-01`–`@story-08`) on first pass (31 Vitest + Chromium smoke)
    - Metrics: ~396k total (~42.8k uncached in / ~343.8k cache read / ~9.3k out, **$0.21**, 12 turns, 11 calls, 3m 44s active; 10f `+418/-9` app/test)
  - **SourceSpec v2 (`sourcespec-r2-sol62`)** passed **43/43** (`@story-01`–`@story-08`) **on first pass** (29 Vitest + **80 Playwright BDD scenarios / 1,096 steps**)
    - Metrics: ~3.44M total (~105.7k uncached in / ~3.31M cache read / ~25.7k out, **$0.80**, 51 turns, 47 calls, 14m 38s active; 14f `+585/-32` app/test, 5f `+282/-4` specs/workflow — **44% cheaper and 49% fewer turns than OpenSpec's $1.42 / 100 turns**, and cheaper than Round 1 SourceSpec v1's $0.93 / 54 turns)
    - `sspc-change-proposal` paused with three exact moderation policy decisions (author notice with hide reason, blocking author edit/delete/repost bypass while hidden, and one open flag per reporter with dismiss vs. hide resolution); `sspc-change-close` confirmed all 76 prior BDD scenarios remained untouched.
  - **OpenSpec (`openspec-r2-sol62`)** passed **42/43** first pass → **43/43** after 1 UAT repair pass (99 Vitest + Chromium smoke)
    - Failure root cause: omitted the confirmation `<dialog>` when hiding a review on `/moderation` (and had not locked down hidden-review deletion/reposting).
    - Metrics: ~7.81M total (~173.3k uncached in / ~7.61M cache read / ~31.2k out, **$1.42**, 100 turns, 95 calls, 15m 12s active; initial `$0.97` / 74t + repair `+$0.24` / +13t + archive `+$0.21` / +13t; 16f `+592/-30` app/test, 12f `+330/-10` specs/workflow)

- Story 9 _(Personal Yearly Reading Statistics & DNF Revisit — completes Round 2)_
  - Harness note: updated `story-09-reading-stats-and-dnf-revisit.spec.js` to accept `"Total pages finished"` alongside `"pages read"` in `readYearlyStats` (used by Control) and `<summary>Flag this review</summary>` alongside `<button>` in Test 46 (matching Story 08, used by OpenSpec), and wrapped `story-07`'s `deleteReadSessionByDate` button lookup in `expect.poll` to eliminate an async `ReadHistory` fetch timing race observed on SourceSpec v2.
  - **De-hinted ambiguity finding (SourceSpec v2 & OpenSpec):** On the de-hinted Story 09 prompt, **Control was the only arm to pass 46/46 on first pass**. Both SourceSpec v2 and OpenSpec independently assumed that clicking *Start Reading Again* on a DNF book (with no prior finish) immediately restores the reader's rating to public averages while still `reading`—failing Test 45 (`45/46` behavioral first pass). Neither arm asked the PO about that specific rule (SourceSpec v2 asked two good stats questions on average-rating scope and page-count rounding, and OpenSpec asked only about undated legacy DNFs). Both handled the identical behavioral UAT repair cleanly on the next run.
  - **Control (`control-r2-sol62`)** passed **46/46** (`@story-01`–`@story-09`) **on first pass** (32 Vitest + Chromium smoke)
    - Metrics: ~678k total (~65.0k uncached in / ~606.2k cache read / ~6.7k out, **$0.26**, 17 turns, 16 calls, 3m 29s active; 11f `+238/-19` app/test)
  - **SourceSpec v2 (`sourcespec-r2-sol62`)** passed **45/46** behavioral first pass → **46/46** after 1 UAT repair pass (33 Vitest + **85 Playwright BDD scenarios / 1,213 steps**)
    - Metrics: ~5.64M total (~134.5k uncached in / ~5.48M cache read / ~30.0k out, **$1.12**, 67 turns, 62 calls, 17m 41s active; initial `$0.76` / 48t + repair `+$0.22` / +12t + closeout `+$0.14` / +7t; 15f `+518/-50` app/test, 5f `+281/-15` specs/workflow)
    - `sspc-change-close` confirmed **zero weakening** across all 65 pre-existing Gherkin declarations (80 expanded scenarios), steps, and step definitions—finishing Round 2 with **zero scenario-weakening incidents across all 9 stories** (and zero catalog-ID reconciliation detours).
  - **OpenSpec (`openspec-r2-sol62`)** passed **45/46** behavioral first pass → **46/46** after 1 UAT repair pass (107 Vitest)
    - Metrics: ~5.87M total (~133.0k uncached in / ~5.71M cache read / ~25.3k out, **$1.09**, 70 turns, 65 calls, 12m 48s active; initial `$0.76` / 52t + repair `+$0.18` / +10t + archive `+$0.15` / +8t; 16f `+424/-13` app/test, 12f `+331/-12` specs/workflow)

### Final Round 2 Cumulative Metrics — Stories 1–9 (via `collect-metrics.mjs`)

| Run | Sessions | Prompts | Turns | Tool Calls | Active Time | Uncached In | Cache Read | Output | Cost ($) | App & Test Diff | Specs & Workflow Diff |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --- | --- |
| **control-r2-sol62** | 9 | 11 | 158 | 147 | 43m 47s | 574.6k | 5.30M | 100.9k | $2.69 | 37f (+4,209 / -16) | 1f (+1 / -0) |
| **sourcespec-r2-sol62** | 9 | 39 | 415 | 376 | 123m 35s | 990.9k | 26.40M | 228.2k | $6.90 | 52f (+5,702 / -24) | 30f (+3,289 / -0) |
| **openspec-r2-sol62** | 9 | 40 | 573 | 533 | 119m 10s | 1.30M | 39.86M | 238.6k | $8.96 | 55f (+5,349 / -14) | 76f (+2,486 / -0) |

### Round 2 Phase Breakdown (`v1.0` Stories 1–5 vs. Phase 2 Stories 6–9)

| Run | `v1.0` (Stories 1–5) | Phase 2 (Stories 6–9) | Round 2 Total | Black-Box First-Pass Rate | PO Questions Asked | Final Own Suite |
| --- | --- | --- | --- | --- | --- | --- |
| **control-r2-sol62** | $1.44 / 80t / 24m 50s | $1.25 / 78t / 18m 57s | **$2.69 / 158t / 43m 47s** | **7/9 stories** (46/46; repairs on S4, S7) | 0/9 stories | 32 Vitest (0 browser) |
| **sourcespec-r2-sol62** | $3.27 / 199t / 63m 46s | $3.63 / 216t / 59m 49s | **$6.90 / 415t / 123m 35s** | **7/9 stories** (46/46; repairs on S4, S9; **only 1st-pass on S7**) | **8/9 stories** (S2–S9) | **33 Vitest + 85 Playwright BDD (1,213 steps)** |
| **openspec-r2-sol62** | $4.00 / 254t / 59m 23s | $4.96 / 319t / 59m 47s | **$8.96 / 573t / 119m 10s** | **5/9 stories** (46/46; repairs on S4, S7, S8, S9) | 1/9 stories (S9) | 107 Vitest (0 browser) |

### Round 1 (Hinted) vs. Round 2 (De-Hinted + SourceSpec v2)

| Arm | Round 1 Total | Round 2 Total | Cost / Turn Delta (R1 → R2) | First-Pass Rate (R1 → R2) | Specs & Workflow Diff (R1 → R2) |
| --- | --- | --- | --- | --- | --- |
| **Control** | $3.57 / 232t / 56m 14s | **$2.69 / 158t / 43m 47s** | **-25% cost / -32% turns** | 9/9 → **7/9** | +1 → +1 |
| **SourceSpec** | $7.75 / 510t / 115m 49s | **$6.90 / 415t / 123m 35s** | **-11% cost / -19% turns** | 8/9 → **7/9** | **+12,642 → +3,289 (-74%)** |
| **OpenSpec** | $12.27 / 830t / 129m 3s | **$8.96 / 573t / 119m 10s** | **-27% cost / -31% turns** | 7/9 → **5/9** | +2,852 → +2,486 (-13%) |

### Final Story 09 Codebase Sizes & Styling

- **`control-r2-sol62`**: **3,222 prod LOC** (`src/` 1,696 = 1,336 TS/TSX across 12 files + **360 CSS**; `server/` 1,149; `shared/` 171; `prisma/` 206) + **1,048 test LOC** (6 Vitest files). Only styled app (forest-green palette, button styles, responsive book cards).
- **`sourcespec-r2-sol62`**: **2,889 prod LOC** (**smallest production codebase**, 21% smaller than OpenSpec and 10% smaller than Control; `src/` 1,539 = 1,365 TS/TSX across 11 files + 174 CSS; `server/` 1,163; `prisma/` 187) + **2,240 test/step LOC** (900 Vitest + 1,340 BDD step defs) + **1,406 `.feature` LOC** (8 files) + **1,031 archived change/brief LOC** (18 files). Structural skeleton CSS.
- **`openspec-r2-sol62`**: **3,648 prod LOC** (`src/` 2,116 prod = 1,932 TS/TSX across 20 files + 184 CSS; `server/` 1,168; `shared/` 139; `prisma/` 225) + **1,814 test LOC** (1,670 server + 144 client Vitest across 11 files) + **745 main spec LOC** (11 files) + **1,755 archived change LOC** (54 files). Structural skeleton CSS.

### Round 2 Takeaways

- **SourceSpec v2 (`spike/graph-inspect`) validated every Round 1 upgrade simultaneously:**
  - **23% cheaper (`$6.90` vs. `$8.96`), 28% fewer turns (415 vs. 573), and 33% fewer total tokens (~27.6M vs. ~41.4M) than OpenSpec** across all 9 stories—widening to **27% cheaper (`$3.63` vs. `$4.96`) and 32% fewer turns (216 vs. 319)** in Phase 2—while delivering **85 real Chromium Playwright BDD scenarios (1,213 steps)** instead of backend-only Vitest tests and the **smallest production codebase** (2,889 LOC).
  - **11% cheaper and 19% fewer turns than Round 1 SourceSpec v1 (`$6.90 / 415t` vs. `$7.75 / 510t`)** while doing strictly more work: `sspc-implementation-brief` ran on **9/9** stories (vs. 4/9 in Round 1), `sspc-change-close` ran a scenario-diff audit on **9/9** stories with **zero scenario-weakening incidents** (fixing Round 1 Story 7's regression), BDD coverage nearly doubled in steps (**1,213 vs. 654 steps**), and the committed spec/workflow footprint shrank **74% (`+3,289` vs. `+12,642` lines)** with zero catalog-ID reconciliation detours after retiring the committed YAML catalogs in favor of `sourcespec list` / `sourcespec inspect`.
- **De-hinted stories exposed why pre-code PO dialogue matters—and where it still has blind spots:**
  - SourceSpec v2 paused to ask substantive product questions on **8/9 stories** (Stories 02–09), vs. **1/9** for OpenSpec and **0/9** for Control. On **Story 07**, that pause directly caught the DNF re-read rating-eligibility rule before coding, making SourceSpec v2 the **only arm to pass Story 07 on first pass** (`40/40`, 43% cheaper than OpenSpec's `$1.66` repair cycle).
  - Conversely, **OpenSpec struggled most under de-hinting**: its first-pass rate dropped from 7/9 to **5/9** (just **1/4** in Phase 2: repairs on Stories 04, 07, 08, and 09) because it drafted formal specs from its own unverified assumptions without pausing to clarify ambiguous cross-story rules.
  - **Control remains unbeatable on raw greenfield speed/cost (`$2.69`, 158 turns, 43m 47s)** and tied SourceSpec v2 at **7/9 first-pass** (even passing Story 09 on first pass where both spec arms guessed wrong on in-progress DNF restart rating eligibility)—showing that structured workflows only beat silent guessing when they actually ask about the unstated invariant (as SourceSpec v2 did on Story 07, and missed on Stories 04 and 09).
- **Remaining workflow observation:** Even with SourceSpec v2's `sspc-change-proposal` discipline, two de-hinted omissions slipped past its question list (Story 04 optional numeric rating; Story 09 in-progress DNF restart rating exclusion). Both were caught cleanly by UAT and repaired in 7–12 turns without weakening a single existing scenario—reinforcing that concise PO clarification + executable BDD regressions work best together, and that `sspc-change-proposal` can get even sharper by explicitly checking *state-transition invariants* against prior archived changes (e.g., DNF → Reading rating exclusion).

---

## Round 2 Local Model Experiment — `qwen4:35b-a3b` (High, Ollama MLX `nvfp4`) — Full 9-Story Run (Stories 1–9)

_12/09/2026 – 12/14/2026_

- **Setup:** Same Round 2 de-hinted behavioral PRD + Stories 01–09 (`PRD-behavioral.md` + `user-stories-behavioral/01`–`09`) and merged SourceSpec v2 (`main` @ `84f50bb`), run sequentially (one arm at a time) against local **`studio-ollama / qwen4:35b-a3b`** (`runner: mlx`, `nvfp4`, ~23.2 GiB on 64 GB Mac Studio, `contextWindow: 262144`, `maxTokens: 32768`, `--thinking high`, `$0.00` API cost).
- **Critical benchmark-isolation discovery:** On the first Story 01 Control attempt inside `implementations/control-r2-qwen4-35b`, `qwen4:35b-a3b` read `AGENTS.md` (*"DO NOT INVESTIGATE ANY SIBLING IMPLEMENTATIONS OR USE CONTEXT FROM THE PARENT DIRECTORY"*), ignored it, read `../../user-stories/01-auth-and-shell.md` and `../../acceptance/tests/story-01-auth-and-shell.spec.js`, and ran `run-acceptance.mjs` directly to self-grade 11/11. That run was discarded, and both arms were re-stamped into physically isolated neutral paths (`/tmp/mylibrary-bench/a/mylibrary` for Control and `/tmp/mylibrary-bench/b/mylibrary` for SourceSpec v2) where `ls ..` exposes nothing outside the repo. Every clean session JSONL across all 9 stories (all 20 clean sessions) was audited with **`outOfRepo: []`**.
- **Environment incident (`/tmp` 3-day cleanup during Story 09):** After Control completed and verified 46/46 on Story 09 and SourceSpec v2 completed Story 08 (43/43), macOS's built-in `/private/tmp` 3-day periodic cleaner swept untouched Dec 8–9 starter-template files (`tsconfig*.json`, `vite.config.ts`, `vitest.config.ts`, `.gitignore`, `scripts/db-reset.mjs`, stale `node_modules` / `.git` files) mid-way through SourceSpec v2's first Story 09 attempt (`66t / 87c / 46m 4s`, cancelled once detected). Zero application, test, feature, or change-doc files were lost. Both arms were moved to a persistent isolated path (`/Users/taylor/mylibrary-bench-qwen4/{a,b}/mylibrary`), untouched starter config files were restored from the initial scaffold commit + `npm ci`, Control (`46/46`) and SourceSpec v2 Story 08 (`149/149` BDD) were re-verified green, and SourceSpec v2 Story 09 was re-run cleanly from scratch. Clean Story 09 metrics below use the clean re-run (excluding the aborted `/tmp`-sweep session).
- **Harness notes (zero assertion weakening):**
  - `story-02`–`04`: wrapped pagination text diff in `expect.poll`, accepted split `?sort=year&order=asc`, accepted `<button>View book</button>` on local ISBN hit, accepted `role="alert"` explicit delete confirmation boxes, and stripped `<option>` elements when asserting public average excludes `2.75`.
  - `story-05`: switched goal-progress regex assertions from `textContent` to `innerText()` so adjacent `<option>2022</option>` didn't concatenate onto `2 of 5` as `20222 of 5`, and added `reads` to `findGoalTargetInput`.
  - `story-06`: avoided clicking disabled submit on blank-tag validation (accepting disabled submit button alongside alert/validation), and scoped `not.toContainText(/\bepic\b/i)` to the personal tags section (Control's seeded *The Odyssey* synopsis contains *"Homer's epic"*).
  - `story-07`: added `reads` to goal target input and `read (?:this book )?again` to re-read trigger; switched goal-progress assertions to `innerText()`; aligned `ensureBookViaLookup` (`View book` button + load wait), `/catalog` search via search input (SourceSpec uses `?query=`, not `?q=`), and `role="alert"` delete confirmation box.
  - `story-08`: tightened rating-control regex from `/rating|star/i` to `/rating|\bstars?\b/i` (so `"Start a re-read"` didn't match `"star"`), added a 1s timeout + catch to `getInputMeta` against transient SPA loading detaches, read non-`<select>` text when asserting `3 stars` is absent (avoiding `<option>3 stars</option>`), switched final goal check to `innerText()`, searched `/catalog` via search input, and accepted SourceSpec's inline two-step hide confirmation `<form>` (`Moderation reason` + `Yes, hide this review` + `Cancel`) alongside `dialog`/`alertdialog`/`alert`.
  - `story-09`: added `<section>` to `readYearlyStats` card parser (Control used semantic `<section>` stat cards), waited for status `<select>` to finish loading in `finishActiveRestartedBook`, tightened `/rating|\bstars?\b/i`, accepted `Not yet rated` alongside `No ratings yet` (matching Story 04), and aligned `/catalog` search, `innerText()` goal check, and confirmation-panel matchers.

### Per-Story Results (`qwen4:35b-a3b` High, Isolated)

- **Story 1** _(Sign-In & App Shell)_
  - **Control (`d85ff81`)**: **7/11** first pass → **11/11** after 1 repair (`29t`, 37 calls, 7m 56s active, `20.4k` in / `781.8k` cache / `20.8k` out, 12 Vitest; missed `/login` redirects on signed-out access & sign-out, rendered `<nav>` while signed out, and used one combined blank-field alert).
  - **SourceSpec v2 (`0de8bee`)**: **10/11** first pass → **11/11** after 1 repair (`90t`, 97 calls, 24m 37s active, `48.0k` in / `5.82M` cache / `61.6k` out, 1 Vitest + **12 Playwright BDD scenarios / 74 steps** + runtime HTTP edges bridge; paused with 3 PO questions upfront, nailed `/login` redirects & hidden nav, missed only per-field blank-field error style; ~35–40t was one-time `cucumber.mjs` ESM bootstrap; closeout confirmed zero weakening).
- **Story 2** _(Shared Book Catalog & ISBN Lookup)_
  - **Control (`69c0a1d`)**: **18/19** first pass → **19/19** after 1 repair (`66t`, 84 calls, 36m 24s active, `48.6k` in / `6.49M` cache / `120.4k` out, 43 Vitest; **missed ISBN-10/13 checksum validation**—called external service on `9780140449130`; 1 narration-only nudge).
  - **SourceSpec v2 (`51ad06a`)**: **19/19 FIRST PASS** (`122t`, 151 calls, 91m 47s active, `187.9k` in / `13.94M` cache / `344.4k` out, 9 Vitest + **33 Playwright BDD scenarios / 227 steps**; asked 4 PO questions upfront including ISBN-10 → 13 normalization/checksums, avoiding Control's bug; spent extra turns debugging a stale port-3000 process during BDD; closeout confirmed zero weakening).
- **Story 3** _(Personal Reading Shelves & Progress)_
  - **Control (`3a4a3e6`)**: **21/24** first pass → **24/24** after 1 repair (`52t`, 57 calls, 28m 3s active, `52.5k` in / `3.82M` cache / `70.1k` out, 61 Vitest; **made DNF stopping point and reason optional** on both add and update).
  - **SourceSpec v2 (`13e8583`)**: **24/24 FIRST PASS** (`120t`, 133 calls, 73m 21s active, `479.0k` in / `13.91M` cache / `327.5k` out, 9 Vitest + **54 Playwright BDD scenarios / 440 steps**; asked 5 PO questions upfront—explicitly asking whether DNF stop/reason was skippable, avoiding Control's bug; brief caught `parseOptionalInt` rejecting `0` and BDD DB-ordering hazards upfront; 1 narration-only nudge; closeout confirmed zero weakening).
- **Story 4** _(Quarter-Star Ratings & Community Reviews)_
  - **Control (`05309d6`)**: **28/29** first pass → **29/29** after 1 repair (`41t`, 52 calls, 14m 27s active, `60.4k` in / `2.41M` cache / `36.9k` out, 86 Vitest; missed text-only reviews without numeric rating—same universal ambiguity as all 3 Sol 6.2 arms).
  - **SourceSpec v2 (`a5b2cb7`)**: **28/29** first pass → **29/29** after 1 repair (`117t`, 124 calls, 49m 14s active, `193.7k` in / `11.78M` cache / `204.7k` out, 9 Vitest + **72 Playwright BDD scenarios / 600 steps**; asked 4 PO questions + flagged unshelved-book review cascade in brief; missed same text-only review ambiguity; 2 early-stop nudges; closeout confirmed zero weakening).
- **Story 5** _(Personal Library & Annual Reading Goal — completes `v1.0`)_
  - **Control (`cb25d9b`)**: **32/32 FIRST PASS** (`95t`, 104 calls, 33m 5s active, `97.6k` in / `8.08M` cache / `81.5k` out, 99 Vitest).
  - **SourceSpec v2 (`354fd05`)**: **32/32 FIRST PASS** (`95t`, 117 calls, 44m 14s active, `312.6k` in / `10.21M` cache / `327.5k` out, 9 Vitest + **90 Playwright BDD scenarios / 763 steps**; asked 5 PO questions upfront; 2 narration-only nudges; closeout confirmed zero weakening across all 5 prior feature files).
- **Story 6** _(Personal Reader Tags & Canonical Content Warnings)_
  - **Control (`eadf114`)**: **35/36** first pass → **36/36** after 1 repair (`74t`, 82 calls, 40m 27s active, `76.0k` in / `8.67M` cache / `103.2k` out, 113 Vitest; allowed tagging unshelved books with `201` and deduplicated tags case-sensitively).
  - **SourceSpec v2 (`b9f3931`)**: **35/36** first pass → **36/36** after 1 repair (`170t` across main + fresh closeout session to avoid Pi's 300s HTTP timeout at ~240K context, 193 calls, 89m 28s active, `304.8k` in / `16.81M` cache / `490.8k` out, 9 Vitest + **116 Playwright BDD scenarios / 987 steps**; asked 5 PO questions upfront catching both unshelved tagging and case-insensitive dedup; missed only preserving active `exclude=` warning filters when submitting `/catalog` search; closeout confirmed zero weakening).
- **Story 7** _(Re-Reads & Multi-Completion Goals)_
  - **Control (`75d606d`)**: **36/40** first pass → **39/40** after 1st repair → **40/40** after 2nd repair (`105t`, 119 calls, 74m 58s active, `244.6k` in / `11.32M` cache / `395.8k` out, 2 compactions, 140 Vitest; **broke Story 05**—main shelf `finished → dnf` stopped decrementing the annual goal—plus omitted completion-date input on `Finished`/re-reads, excluded ratings on DNF re-reads despite a retained prior finish, and left stale `ShelfEntry.finishedAt` on single-session deletion).
  - **SourceSpec v2 (`0f4f7dc`)**: **37/40** first pass (0 Story 01–06 regressions — Story 05 stayed green!) → **40/40** after 1 repair (`126t`, 146 calls, 66m 10s active — **faster than Control!**, `160.8k` in / `14.21M` cache / `234.2k` out, 1 compaction, 0 nudges, 9 Vitest + **137 Playwright BDD scenarios / 1,240 steps**; missed completion-date input, single-session delete for current read, and DNF re-read rating eligibility with retained finish—fixed all three in one clean UAT pass with +5 purely additive BDD scenarios; closeout confirmed zero weakening).
- **Story 8** _(Review Flagging & Librarian Moderation)_
  - **Control (`4f6e411`)**: **43/43 FIRST PASS** (`95t`, 96 calls, 36m 26s active, `124.8k` in / `8.32M` cache / `79.4k` out, 1 narration-only nudge, 154 Vitest).
  - **SourceSpec v2 (`2a26e6d`)**: **43/43 FIRST PASS** (`98t` total incl. proposal, brief, 149 BDD, and closeout — virtually identical turn count to Control!, 111 calls, 40m 40s active, `88.3k` in / `9.03M` cache / `97.3k` out, 0 compactions, 0 nudges, 9 Vitest + **149 Playwright BDD scenarios / 1,468 steps**; asked 3 PO questions upfront; closeout confirmed zero weakening; rendered inline confirmation `<form>` without `role="dialog"`).
- **Story 9** _(Personal Reading Stats & DNF Re-Start Lifecycle — completes Round 2 Qwen 4)_
  - **Control (`5904b94`)**: **46/46 FIRST PASS** (`67t`, 96 calls, 46m 4s active, `191.1k` in / `7.22M` cache / `257.4k` out, 1 compaction, 0 nudges, 165 Vitest).
  - **SourceSpec v2 (`865ce7f`)**: **46/46 FIRST PASS** (`117t` across main + fresh continuation/closeout session after hitting Pi's 300s prefill timeout at 230K tokens, 141 calls, 95m 38s active, `159.4k` in / `12.63M` cache / `171.0k` out, 0 compactions, 1 narration-only nudge, 9 Vitest + **163 Playwright BDD scenarios / 1,732 steps**; asked 3 PO questions upfront including **explicitly flagging the Story 03/04 hold-out rule interaction when re-starting `dnf → reading`**—avoiding the exact bug that tripped both Sol 6.2 spec arms on Story 09!; closeout confirmed zero weakening across all 9 stories).

### Final Cumulative 9-Story Comparison — `qwen4:35b-a3b` (High) vs. `gpt-6.2-sol` (Medium)

| Run | Model | 1st-Pass Rate (S1–S9) | Total UAT Repairs | Cross-Story Regressions | PO Qs | Turns / Calls | Active Time | Uncached / Cache / Out | Cost | Final Prod LOC (CSS) | Final Own Suite |
| --- | --- | --- | --: | --: | --- | --: | --: | --- | --: | --: | --- |
| **Control (Qwen 4)** | `qwen4:35b-a3b` (High) | **3/9** (S5, S8, S9) | 7 (across 6 stories) | 1 (S7 broke S5) | 0/9 | 624 / 727 | 317m 50s | 916.0k / 57.12M / 1.17M | `$0.00` | 9,682 (1,074 CSS) | 165 Vitest (0 browser) |
| **SourceSpec v2 (Qwen 4)** | `qwen4:35b-a3b` (High) | **5/9** (S2, S3, S5, S8, S9) | **4** (across 4 stories) | **0** | **9/9** | 1,055 / 1,213 | 575m 9s | 1.93M / 108.35M / 2.26M | `$0.00` | **7,235** (233 CSS) | 9 Vitest + **163 Playwright BDD (1,732 steps)** |
| *Control (Sol 6.2 ref)* | *`gpt-6.2-sol` (Med)* | *7/9 (repairs S4, S7)* | *2* | *0* | *0/9* | *158 / 147* | *43m 47s* | *574.6k / 5.30M / 100.9k* | *`$2.69`* | *3,222 (360 CSS)* | *32 Vitest (0 browser)* |
| *SourceSpec v2 (Sol 6.2 ref)* | *`gpt-6.2-sol` (Med)* | *7/9 (repairs S4, S9)* | *2* | *0* | *8/9* | *415 / 376* | *123m 35s* | *990.9k / 26.40M / 228.2k* | *`$6.90`* | *2,889 (174 CSS)* | *33 Vitest + 85 Playwright BDD (1,213 steps)* |
| *OpenSpec (Sol 6.2 ref)* | *`gpt-6.2-sol` (Med)* | *5/9 (repairs S4, S7–S9)* | *4* | *0* | *1/9* | *573 / 533* | *119m 10s* | *1.30M / 39.86M / 238.6k* | *`$8.96`* | *3,648 (184 CSS)* | *107 Vitest (0 browser)* |

### Qwen 4 Phase Breakdown (`v1.0` Stories 1–5 vs. Phase 2 Stories 6–9)

| Arm | `v1.0` (Stories 1–5) | Phase 2 (Stories 6–9) | Full 9-Story Total | SourceSpec / Control Overhead (`v1.0` → Phase 2 → Total) |
| --- | --- | --- | --- | --- |
| **Control (Qwen 4)** | 283t / 334c / 119m 55s (`1/5` 1st-pass) | 341t / 393c / 197m 55s (`2/4` 1st-pass) | **624t / 727c / 317m 50s** (`3/9`) | — |
| **SourceSpec v2 (Qwen 4)** | 544t / 622c / 283m 13s (`3/5` 1st-pass) | 511t / 591c / 291m 56s (`2/4` 1st-pass) | **1,055t / 1,213c / 575m 9s** (`5/9`) | **Turns:** `1.92×` → **`1.50×`** → **`1.69×`** · **Time:** `2.36×` → **`1.47×`** → **`1.81×`** |

### Time-Gap Decomposition (`+257.3 min` SourceSpec v2 vs. Control)

Measured directly from all 20 clean session JSONLs (`575.1m` SourceSpec v2 vs. `317.8m` Control):

| Bucket | SourceSpec v2 | Control | Delta |
| --- | --: | --: | --: |
| **`sspc-change-proposal` (9 stories)** | 30.3m (114t, 60k out) | — | +30.3m |
| **`sspc-implementation-brief` (S1–S7 separate; S8–S9 inline)** | ~24.5m (89t, 60k out) | — | +24.5m |
| **Implementation + own tests / Playwright BDD** | **435.5m** (671t, 1.90M out) | **256.6m** (514t, 966k out) | **+178.9m** |
| **UAT repairs** | **41.3m** (79t, 4 repairs) | **61.2m** (110t, 7 repairs) | **-19.9m** |
| **`sspc-change-close` (9 audits + final BDD runs)** | 43.5m (102t, 88k out) | — | +43.5m |
| **Total** | **575.1m (1,055t)** | **317.8m (624t)** | **+257.3m (+431t)** |

- **SourceSpec's planning & closeout ceremony was a small fraction of the gap:** Proposals (`30.3m`), separate briefs (`~24.5m`), and closeouts (`43.5m`, much of which was re-running `npm run bdd`) totaled **~98m (~17% of SourceSpec's runtime)** and generated `<10%` of its output tokens—partially offset by saving **-19.9m** on fewer UAT repairs (`41.3m` vs. Control's `61.2m`).
- **Real-browser Playwright BDD authoring, runtime, and shared-DB debugging accounted for ~70% of the gap:**
  - Raw test execution took **41.5m across 127 Playwright/Cucumber runs** vs. Control's **10.9m** for ~1.5s in-process Vitest runs (**+31m** pure tool wait).
  - Running 10 `.feature` files sequentially against one shared disposable SQLite DB forced Qwen 4 into long debugging loops tracking cumulative state across prior stories. Just four BDD-heavy stories produced **+199m** of the `+257m` gap: S02 (`+55.4m`, stale port-3000 + Playwright stub flake), S03 (`+45.3m`, 21 new browser scenarios + DB state ordering), S06 (`+49.0m`, 26 new scenarios + 2 compactions), and S09 (`+49.5m`, `35.8m` debugging 2 miscounted cumulative-DB expectations in the new `.feature` file). When BDD avoided shared-DB snags or compaction loops, SourceSpec was **faster than Control on S07** (`66.2m` vs. `75.0m`) and **nearly tied on S08** (`40.7m` vs. `36.4m`, `98t` vs. `95t`).
- **`--thinking high` multiplied every extra turn by ~30 seconds:** Both arms had identical LLM latency per turn (**30.0s/turn** SourceSpec vs. **29.5s/turn** Control; ~71 vs. ~63 tok/s), and **83.5%** of SourceSpec's `2.26M` output tokens were `<thinking>` blocks (76.9% on Control; only 1.8% visible prose). Every extra turn spent editing step definitions or debugging a DOM selector paid a ~30s local reasoning tax (`+431 turns × 30s ≈ +215m`).
- **Context growth & compactions (8 vs. 3):** Multi-phase sessions carrying 10 `.feature` files + 1,928-line `steps.ts` hit 224K–241K context in 5 of 9 stories, triggering **8 Pi compactions** (vs. 3 on Control), **1.93M uncached input tokens** (vs. 916k), and **156 turns >60s** (`324m` total vs. Control's 80 turns / `172m`).
- **Actionable speedups for future local-model runs:** Resetting the BDD DB per feature file and running targeted `.feature` files during dev (reserving the full 163-scenario sweep for final verification) plus testing `--thinking medium` or fresh sessions between brief/impl/closeout would likely eliminate 100–150+ minutes of the local runtime gap without sacrificing SourceSpec's quality edge.

### Final Story 09 Codebase Sizes (`qwen4:35b-a3b` High)

- **Control (`/Users/taylor/mylibrary-bench-qwen4/a/mylibrary`)**: **9,682 prod LOC** (`src/` 5,814 = 4,740 TS/TSX + **1,074 CSS**; `server/` 3,516; `prisma/` 352) + **5,272 test LOC** (14 Vitest files, 165 tests). Full custom visual styling.
- **SourceSpec v2 (`/Users/taylor/mylibrary-bench-qwen4/b/mylibrary`)**: **7,235 prod LOC** (**25% smaller than Control**; `src/` 4,084 = 3,851 TS/TSX + 233 CSS; `server/` 2,888; `prisma/` 263) + **91 unit-test LOC** (2 Vitest files, 9 tests) + **1,928 BDD step/support LOC** + **2,077 `.feature` LOC** (10 files, 46 Rules, 154 scenario blocks → **163 expanded Playwright BDD scenarios / 1,732 steps**). Minimal structural CSS.

### Key Takeaways from the Full 9-Story Local `qwen4:35b-a3b` Experiment

- **A local 35B MoE model (`qwen4:35b-a3b`, 3B active params) completed the entire 9-story full-stack benchmark (`46/46`) at `$0.00` API cost — and SourceSpec v2 amplified it far more than on the frontier model:**
  - While `gpt-6.2-sol` tied Control and SourceSpec v2 at `7/9` first-pass, on `qwen4:35b-a3b` **SourceSpec v2 beat Control `5/9` vs. `3/9` first-pass**, cut total UAT repairs from **7 to 4**, suffered **zero cross-story regressions** (vs. Control breaking Story 05 during Story 07), and paused with substantive PO questions on **9/9 stories** (vs. `0/9` on Control)—catching ISBN checksums (S2), mandatory DNF stopping point + reason (S3), unshelved tagging + case-insensitive dedup (S6), and even the subtle `dnf → reading` rating hold-out invariant on Story 09 (which both `gpt-6.2-sol` spec arms had missed!).
- **Overhead shrank sharply during Phase 2 evolution (where brownfield discipline actually pays off):**
  - Across `v1.0` (Stories 1–5), SourceSpec v2 took **1.92× Control's turns / 2.36× active time** because of one-time BDD harness setup. In Phase 2 (Stories 6–9), as Control started tripping over cross-story interactions (2 repairs on S7, 341 turns), SourceSpec v2's overhead dropped to **1.50× turns / 1.47× active time**—beating Control in active time on Story 07 (`66m 10s` vs. `74m 58s`) and essentially matching Control in turns on Story 08 (`98t` vs. `95t`). Across all 9 stories, SourceSpec v2's overhead ratio on Qwen 4 (**1.69× turns / 1.81× time**) was **much lower** than on `gpt-6.2-sol` (**2.63× turns / 2.82× time**).
- **Leaner production code, massive real-browser regression net, zero weakening:**
  - SourceSpec v2 produced a **25% smaller production codebase** (**7,235 vs. 9,682 prod LOC**), wrote **163 real Chromium Playwright BDD scenarios (1,732 steps)**—nearly **double** `gpt-6.2-sol`'s 85 scenarios—and `sspc-change-close` audited **zero scenario weakening across all 9 stories**.
- **Operational realities of local `--thinking high` today:**
  - Total wall-clock active time was **5h 18m** (Control) / **9h 35m** (SourceSpec v2) vs. **44m / 2h 04m** on `gpt-6.2-sol`, driven by `--thinking high` generating **1.17M / 2.26M output tokens** (~10× Sol 6.2 Medium). Sessions approaching ~230–240K context risked hitting Pi's 300s HTTP timeout on cold KV prefill (resolved cleanly by running closeout/continuation in a fresh session), and Qwen 4 required **6 manual `"Continue"` nudges** on SourceSpec v2 (2 on Control) across 9 stories when ending a turn on narration text without a tool call.
- **Benchmark hygiene lessons (now validated end-to-end):**
  - **Hard physical isolation** outside `four-concerns/` is mandatory for local models (which otherwise ignore `AGENTS.md` and read sibling acceptance tests), **AND** isolated benchmark directories must live **outside `/tmp`** so macOS's 3-day periodic `/private/tmp` cleaner cannot sweep untouched starter scaffold files during multi-day local runs.

---

## Round 2 Local Model A/B Experiment — Refined `sspc-behaviors` + `sspc-change-close` (Arm C, `qwen4:35b-a3b` High)

_12/14/2026 – 12/15/2026_

- **Hypothesis tested:** Based on the time-gap decomposition above, we refined two SourceSpec v2 skills (uncommitted in `four-concerns/solutions/sourcespec` during validation):
  - `sspc-behaviors/SKILL.md`: keep each `.feature` file self-contained (order-independent), allow passing a targeted `.feature` path for fast inner-loop runs, merge `.sourcespec/cache/runtime-edges.json` updates by feature instead of overwriting unrelated features, and allow targeted feature verification during active iteration.
  - `sspc-change-close/SKILL.md`: explicitly require a fresh **full** BDD suite pass (or an explicit passing CI full-suite run) before archiving.
- **Setup:** Fresh physically isolated repo at `/Users/taylor/mylibrary-bench-qwen4/c/mylibrary` (outside both `four-concerns/` and `/tmp`), same starter scaffold + Round 2 de-hinted behavioral PRD & stories (`user-stories-behavioral/01`–`09`), same `studio-ollama / qwen4:35b-a3b` (`--thinking high`, `$0.00`), strict PO neutrality from `product-owner-answers.md`, all 13 sessions audited with **`outOfRepo: []`**.
- **Harness notes (zero assertion weakening):**
  - `story-01`–`05`: zero harness edits needed during `v1.0`!
  - `story-04` & `story-05`: during Story 06, scoped `setShelfStatus` / `setBookShelfStatus` to `ancestor::section[1]` before `<main>` (and checked `isEnabled()` before submitting) because Story 06 placed the librarian Content Warnings `<form><button disabled>Add warning</button></form>` above `ShelfPanel` inside `<main>`, and guarded `addButton.click({ timeout: 2_000 })` against a transient SPA load race.
  - `story-08`: switched two rating-summary assertions to `main.innerText()` and accepted `"4 from 1 rating"` / `"5 from 1 rating"` alongside `"4.00"` / `"5.00"` (Arm C formatted integer averages without trailing `.00`).

### Full 9-Story Per-Story Comparison — Arm A (Control) vs. Arm B (Baseline SourceSpec v2) vs. Arm C (Refined SourceSpec v2)

| Story | Control (Arm A) | Baseline SourceSpec v2 (Arm B) | **Refined SourceSpec v2 (Arm C)** |
| --- | --- | --- | --- |
| **Story 1** _(bootstrap)_ | 29t · 7m 56s · 20.8k out _(7/11 → 11/11)_ | 90t · 24m 37s · 61.6k out _(10/11 → 11/11)_ | 141t · 70m 28s · 98.4k out _(7/11 → 11/11; 19 BDD / 125 steps; 1 nudge)_ |
| **Story 2** | 66t · 36m 24s · 120.4k out _(18/19 → 19/19)_ | 122t · 91m 47s · 344.4k out _(19/19 1st pass)_ | **65t · 31m 03s · 83.9k out _(19/19 1st pass! 46 BDD / 371 steps)_** |
| **Story 3** | 52t · 28m 03s · 70.1k out _(21/24 → 24/24)_ | 120t · 73m 21s · 327.5k out _(24/24 1st pass)_ | **81t · 42m 44s · 147.5k out _(24/24 1st pass! 58 BDD / 570 steps)_** |
| **Story 4** | 41t · 14m 27s · 36.9k out _(28/29 → 29/29)_ | 117t · 49m 14s · 204.7k out _(28/29 → 29/29)_ | **90t · 52m 48s · 150.3k out _(29/29 1st pass! Only R2 arm; 70 BDD / 774 steps)_** |
| **Story 5** | 95t · 33m 05s · 81.5k out _(32/32 1st pass)_ | 95t · 44m 14s · 327.5k out _(32/32 1st pass)_ | **85t · 43m 20s · 76.8k out _(32/32 1st pass! 91 BDD / 1,100 steps)_** |
| **Story 6** | 74t · 40m 27s · 103.2k out _(35/36 → 36/36)_ | 170t · 89m 28s · 490.8k out _(35/36 → 36/36)_ | **160t · 84m 17s · 131.1k out _(36/36 1st pass! 5 in a row; 115 BDD / 1,486 steps)_** |
| **Story 7** | 105t · 74m 58s · 395.8k out _(36/40 → 40/40; broke S5)_ | **126t · 66m 10s · 234.2k out _(37/40 → 40/40)_** | 217t · 145m 16s · 584.8k out _(38/40 → 40/40; S7 outlier: 2 comp, 3 sessions; 129 BDD)_ |
| **Story 8** | 95t · 36m 26s · 79.4k out _(43/43 1st pass)_ | 98t · 40m 40s · 97.3k out _(43/43 1st pass)_ | **81t · 67m 32s · 100.6k out _(43/43 1st pass! Fewest turns; 142 BDD / 2,145 steps)_** |
| **Story 9** | **67t · 46m 04s · 257.4k out _(46/46 1st pass)_** | 117t · 95m 38s · 171.0k out _(46/46 1st pass)_ | **117t · 49m 15s · 129.0k out _(44/46 → 46/46; -49% time vs B; 161 BDD / 2,487 steps)_** |
| **`v1.0` (S1–S5)** | 283t · 119m 55s · 329.7k out _(1/5 1st, 0 comp)_ | 544t · 283m 13s · 1.27M out _(3/5 1st, 5 comp)_ | **462t · 240m 23s · 556.9k out _(**4/5 1st!**, **0 comp**)_** |
| **Post-Bootstrap `v1.0` (S2–S5)** | 254t · 111m 59s · 308.9k out _(1/4 1st)_ | 454t · 258m 36s · 1.20M out _(3/4 1st, 5 comp)_ | **321t · 169m 55s · 458.5k out _(**4/4 1st!**, **-34% time**, **0 comp**)_** |
| **Phase 2 (S6–S9)** | 341t · 197m 55s · 835.8k out _(2/4 1st, 3 comp)_ | 511t · 291m 56s · 993.3k out _(2/4 1st, 3 comp)_ | 575t · 346m 20s · 945.4k out _(2/4 1st, 2 comp; excl. S7: **358t / 201m 04s / 360.7k out**)_ |
| **7 Steady-State Stories (S2–S6, S8–S9)** | 490t · 234m 56s · 748.9k out _(3/7 1st)_ | 839t · 484m 22s · 1.96M out _(5/7 1st, 7 comp)_ | **679t · 370m 59s · 819.1k out _(**6/7 1st!**, **-23% time**, **-58% out**, **0 comp**)_** |
| **Full 9-Story Total (S1–S9)** | **624t · 317m 50s · 1.17M out** _(3/9 1st, 7 repairs)_ | **1,055t · 575m 09s · 2.26M out** _(5/9 1st, 4 repairs)_ | **1,037t · 586m 43s · 1.50M out _(**6/9 1st!**, **3 repairs**, **-34% out**, **2 comp**)_** |

### Final 3-Way Summary (`qwen4:35b-a3b` High, Stories 1–9)

| Run | 1st-Pass Rate (S1–S9) | Total UAT Repairs | Cross-Story Regressions | PO Qs | Turns / Calls | Active Time | Uncached / Cache / Out | Compactions | Final Prod LOC (CSS) | Final Own Suite |
| --- | --- | --: | --: | --- | --: | --: | --- | --: | --: | --- |
| **Arm A: Control** | 3/9 (S5, S8, S9) | 7 (6 stories) | 1 (S7 broke S5) | 0/9 | 624 / 727 | 317m 50s | 916.0k / 57.12M / 1.17M | 3 | 9,682 (1,074 CSS) | 165 Vitest (0 browser) |
| **Arm B: Baseline SourceSpec v2** | 5/9 (S2, S3, S5, S8, S9) | 4 (4 stories) | **0** | **9/9** | 1,055 / 1,213 | 575m 09s | 1.93M / 108.35M / 2.26M | 8 | 7,235 (233 CSS) | 9 Vitest + 163 Playwright BDD (1,732 steps) |
| **Arm C: Refined SourceSpec v2** | **6/9** (S2–S6, S8) | **3** (S1, S7, S9) | **0** | **9/9** | **1,037 / 1,187** | 586m 43s | 2.30M / 110.41M / **1.50M** | **2** | **6,019** (108 CSS) | **138 Vitest + 161 Playwright BDD (2,487 steps)** |

### Final Story 09 Codebase Size — Arm C (`/Users/taylor/mylibrary-bench-qwen4/c/mylibrary`)

- **6,019 prod LOC** (**38% smaller than Control's 9,682** and **17% smaller than Baseline B's 7,235**; `src/` 3,191 = 3,083 TS/TSX + **108 CSS**; `server/` 2,455; `prisma/` 373)
- **4,037 unit-test LOC** (11 Vitest files, **138 tests**) + **2,414 BDD step/support LOC** + **2,460 `.feature` LOC** (17 files, 63 Rules, 155 scenario blocks → **161 expanded Playwright BDD scenarios / 2,487 steps** — **+44% more BDD steps** and **15× more unit tests** than Baseline B). Minimal structural CSS. Zero scenario weakening across all 9 stories.

### A/B Takeaways — Did the `sspc-behaviors` + `sspc-change-close` Refinements Pay Off?

- **Unambiguous quality, compactness, and token-efficiency win:**
  - **Highest first-pass rate of any Qwen 4 arm (`6/9` vs. Baseline B's `5/9` and Control's `3/9`),** including **5 consecutive first-pass stories (`S2–S6`)**, the **only arm across all 6 Round 2 runs (including all three `gpt-6.2-sol` runs) to pass Story 04 on first pass**, **3 total UAT repairs** (lowest on Qwen 4; S1 header email, S7 completion-date/DNF-reread-rating, S9 restarted-DNF-rating/empty-year-zeros), **0 cross-story regressions**, and **zero scenario weakening** across all 9 stories.
  - **34% fewer output tokens (`1.50M` vs. `2.26M`)**, **75% fewer Pi compactions (`2` vs. `8`)**, and a **17% leaner production codebase (`6,019` vs. `7,235` LOC)** while building **both** 138 Vitest unit/integration tests **and** 161 real-browser Playwright BDD scenarios (2,487 steps).
- **Strong steady-state speedup (`-23%` time, `-19%` turns, `-58%` output tokens) — masked in the 9-story wall-clock total by two non-BDD outliers:**
  - Across the **7 steady-state stories (`S2–S6, S8–S9`)**, Arm C cut active time by **-113m 23s (`-23%`, `370m 59s` vs. `484m 22s`)**, turns by **-19% (`679t` vs. `839t`)**, output tokens by **-58% (`819.1k` vs. `1.96M`)**, and compactions from **7 → 0**—even cutting Story 09 active time in half (`49m 15s` vs. `95m 38s`) despite needing a 17-turn UAT repair!
  - Total 9-story active time finished essentially flat (`586m 43s` vs. `575m 09s`, `+2%`) for two concrete reasons:
    1. **Two stochastic single-story outliers (+125m combined):** Story 01 bootstrap variance (`+45m 51s`, debugging an ESM/seed timeout) and Story 07 (`+79m 06s`, `584.8k` output tokens — **39% of Arm C's entire 9-story output** — after hitting a 200K prefill timeout and 6 consecutive 14K–24K `<thinking>` turns during continuation).
    2. **Reinvested verification budget:** Targeted feature runs were indeed **2.3× faster** than full sweeps (`29s` avg across 84 targeted runs vs. `68s` avg across 58 full runs), and `sspc-change-close` cleanly caught full-suite regressions at closeout. Rather than stopping earlier, Qwen 4 reinvested that faster inner loop into heavier self-testing (running 3× full-suite stability checks on Story 06 and maintaining a 138-test Vitest suite alongside 161 Playwright BDD scenarios).
- **Verdict on the skill refinements:** **Keep both refinements.** Self-contained `.feature` files + targeted inner-loop runs + merged `runtime-edges.json` + mandatory full-suite closeout gate cleanly improved first-pass accuracy (`5/9 → 6/9`), cut compactions by 75% (`8 → 2`), cut output tokens by 34% (`2.26M → 1.50M`), and delivered a 23% steady-state speedup with zero regression trade-offs. For further local-model wall-clock reduction, the remaining bottleneck is no longer BDD structure — it is `--thinking high` reasoning-token spikes on deep multi-phase sessions (suggesting testing `--thinking medium` or splitting long implementation sessions before ~180K context).

---

## Round 2 Frontier Model A/B Experiment — Refined `sspc-behaviors` + `sspc-change-close` (`sourcespec-r2-refined-sol62`, `gpt-6.2-sol` Medium)

_12/15/2026_

- **Setup:** Fresh physically isolated repo run at `/Users/taylor/mylibrary-bench-sol62-refined/mylibrary` (moved to `implementations/sourcespec-r2-refined-sol62` after completion; Qwen 4 Arms A/B/C also moved to `implementations/{control-r2-qwen4,sourcespec-r2-qwen4,sourcespec-r2-refined-qwen4}`), same Round 2 de-hinted behavioral PRD & stories (`user-stories-behavioral/01`–`09`), merged refined SourceSpec v2 skills (`c2517a7`), `openai / gpt-6.2-sol` (`--thinking medium`), strict PO neutrality from `product-owner-answers.md`, all 9 sessions audited with **`outOfRepo: []`** and **0 compactions**.
- **Harness notes (zero assertion weakening):**
  - `story-03`: waited for either the status `<select>` or `"Add to my shelf"` button to render in `openShelfControl` before clicking (eliminating a `/books/:isbn13` SPA fetch race).
  - `story-06`: replaced `checkbox.check()` with `click()` + `expect(checkbox).toBeChecked()` in `applyCatalogExcludeWarning` so React Router v7's `useSearchParams` (`startTransition`) controlled checkbox commit doesn't trip Playwright's synchronous post-click check.

### Per-Story Comparison — Baseline `sourcespec-r2-sol62` vs. Refined `sourcespec-r2-refined-sol62` (`gpt-6.2-sol` Medium)

| Story | Baseline `sourcespec-r2-sol62` | **Refined `sourcespec-r2-refined-sol62`** |
| --- | --- | --- |
| **Story 1** | 11/11 1st pass _(16 BDD)_ | **11/11 1st pass** · `$0.63` · 61t · 13m 53s _(11 Vitest + 16 BDD / 120 steps)_ |
| **Story 2** | 19/19 1st pass | **19/19 1st pass** · `$1.01` · 79t · 20m 40s _(26 Vitest + 38 BDD / 323 steps)_ |
| **Story 3** | 24/24 1st pass | **24/24 1st pass** · `$0.75` · 56t · 15m 03s _(32 Vitest + 46 BDD / 500 steps)_ |
| **Story 4** | 28/29 → 29/29 _(text-only review)_ | **28/29 → 29/29** · `$0.99` · 69t · 16m 16s _(same text-only review; 37 Vitest + 56 BDD / 668 steps)_ |
| **Story 5** | 32/32 1st pass · `$0.74` · 44t · 14m 40s _(67 BDD / 743 steps)_ | **32/32 1st pass** · `$0.96` · 68t · 18m 43s _(41 Vitest + 67 BDD / 859 steps)_ |
| **Story 6** | 36/36 1st pass · `$0.78` · 47t · 11m 50s _(71 BDD / 852 steps)_ | **36/36 1st pass** · `$0.88` · 59t · 16m 20s _(44 Vitest + 73 BDD / 1,000 steps)_ |
| **Story 7** | **40/40 1st pass** · `$0.94` · 51t · 15m 40s _(76 BDD / 962 steps)_ | **40/40 1st pass** · `$0.95` · 68t · 15m 50s _(PO caught DNF re-read rating rule again!; 47 Vitest + 79 BDD / 1,178 steps)_ |
| **Story 8** | 43/43 1st pass · `$0.80` · 51t · 14m 38s _(80 BDD / 1,096 steps)_ | **43/43 1st pass** · `$0.97` · 57t · 16m 23s _(PO caught hidden-review delete/repost lock!; 53 Vitest + 84 BDD / 1,319 steps)_ |
| **Story 9** | 45/46 → 46/46 · `$1.12` · 67t · 17m 41s _(85 BDD / 1,213 steps)_ | **45/46 → 46/46** · `$1.22` · 86t · 19m 55s _(same restarted-DNF-while-reading rule; 57 Vitest + 90 BDD / 1,445 steps)_ |
| **`v1.0` (S1–S5)** | **`$3.27` · 199t · 63m 46s** _(4/5 1st pass)_ | `$4.34` · 333t · 84m 35s _(4/5 1st pass)_ |
| **Phase 2 (S6–S9)** | **`$3.63` · 216t · 59m 49s** _(3/4 1st pass)_ | `$4.02` · 270t · 68m 28s _(3/4 1st pass; **19% cheaper than OpenSpec's `$4.96`**)_ |
| **Full 9-Story Total** | **`$6.90` · 415t / 376c · 123m 35s** _(7/9 1st, 0 reg)_ | **`$8.36` · 603t / 565c · 153m 03s** _(7/9 1st, 0 reg; **7% cheaper than OpenSpec's `$8.96`**)_ |

### Cumulative 4-Way Comparison on `gpt-6.2-sol` (Medium, Stories 1–9)

| Run | 1st-Pass (S1–S9) | UAT Repairs | PO Qs | Turns / Calls | Active Time | Uncached / Cache / Out | Cost ($) | Final Prod LOC (CSS) | Final Own Suite |
| --- | --- | --: | --- | --: | --: | --- | --: | --: | --- |
| **control-r2-sol62** | 7/9 (S4, S7) | 2 | 0/9 | 158 / 147 | 43m 47s | 574.6k / 5.30M / 100.9k | `$2.69` | 3,222 (360) | 32 Vitest (0 browser) |
| **sourcespec-r2-sol62** | 7/9 (S4, S9) | 2 | 8/9 | 415 / 376 | 123m 35s | 990.9k / 26.40M / 228.2k | `$6.90` | **2,889** (174) | 33 Vitest + 85 BDD (1,213 steps) |
| **sourcespec-r2-refined-sol62** | **7/9** (S4, S9) | **2** | **9/9** | 603 / 565 | 153m 03s | **948.6k** / 37.73M / 269.3k | `$8.36` | 3,264 (247) | **57 Vitest + 90 BDD (1,445 steps)** |
| **openspec-r2-sol62** | 5/9 (S4, S7–S9) | 4 | 1/9 | 573 / 533 | 119m 10s | 1.30M / 39.86M / 238.6k | `$8.96` | 3,648 (184) | 107 Vitest (0 browser) |

- **Final codebase size (`sourcespec-r2-refined-sol62`):** **3,264 prod LOC** (`src/` 1,753 = 1,506 TS/TSX + 247 CSS; `server/` 1,218; `shared/` 67; `prisma/` 226) + **2,736 test/step LOC** (1,235 Vitest across 9 files / 57 tests + 1,501 BDD step defs) + **1,555 `.feature` LOC** (8 files, 28 Rules, 72 scenario/outline blocks → **90 expanded Playwright BDD scenarios / 1,445 steps**) + **1,058 archived change/brief LOC** (18 files). Zero scenario weakening across all 9 stories.

### Phase-by-Phase Diagnosis — Why the Same Skill Refinements Helped Qwen 4 Yet Cost `+21%` on `gpt-6.2-sol`

Measured directly from both 9-session JSONL sets (`sourcespec-r2-sol62` vs. `sourcespec-r2-refined-sol62`):

| Phase | Baseline `sourcespec-r2-sol62` | Refined `sourcespec-r2-refined-sol62` | Delta |
| --- | --- | --- | --- |
| **Proposal (`sspc-change-proposal`)** | 64t · `$1.03` · 9.4m | 74t · **`$0.75`** · 9.6m | `-$0.28` / `+10t` |
| **Brief (`sspc-implementation-brief`)** | 83t · `$1.07` · 14.2m | 94t · `$1.16` · 15.7m | `+$0.09` / `+11t` |
| **Implementation + BDD (`sspc-behaviors`)** | 192t · `$3.51` · 78.4m _(1 tgt / 18 full BDD)_ | 333t · `$4.84` · 102.5m _(37 tgt / 12 full BDD)_ | **`+$1.33` / `+141t` / `+24.1m`** |
| **UAT Repairs (S4, S9)** | 26t · `$0.51` · 8.2m _(2 tgt / 2 full BDD)_ | 33t · `$0.51` · 8.2m _(2 tgt / 2 full BDD)_ | **`$0.00` / `0.0m`** |
| **Closeout (`sspc-change-close`)** | 50t · `$0.79` · 13.3m _(17 tgt / 1 full BDD)_ | 69t · `$1.09` · 17.0m _(14 tgt / 5 full BDD)_ | **`+$0.30` / `+19t` / `+3.7m`** |

- **Quality & PO alignment stayed rock-solid (replicating every SourceSpec v2 strength):** Identical **7/9 first-pass rate**, **0 regressions**, **0 scenario weakening**, **9/9 PO questions** (again catching Story 07's DNF re-read rating rule and Story 08's hidden-review delete/repost lock before coding), and even richer verification (**57 Vitest + 90 BDD / 1,445 steps** vs. 33 Vitest + 85 BDD / 1,213 steps) plus **-4% lower uncached input** (`948.6k` vs. `990.9k`).
- **Why cost (`$8.36` vs. `$6.90`, `+21%`) and turns (`603` vs. `415`, `+45%`) went UP on `gpt-6.2-sol`:**
  1. **Targeted BDD added inner-loop iterations instead of replacing slow debug loops:** Unlike Qwen 4 (which spent hours in shared-DB debugging loops on Baseline B), `gpt-6.2-sol` was already fast and clean on Baseline (`19` total BDD runs across all 9 `impl` phases, ~2/story). Encouraging targeted inner-loop runs led `gpt-6.2-sol` to run **49 BDD runs during `impl`** (`37` targeted + `12` full — **2.6× more BDD runs**, `32.4m` vs. `23.0m` BDD tool time), and it *still* ran the full suite before exiting `impl`!
  2. **Tool-batching variance (`codemode` vs. single-file `edit`/`write`/`bash`):** Baseline batched **53%** of its tool calls (`198/376`) into multi-operation `codemode` scripts (`edit: 59, write: 28, bash: 76`), whereas Refined batched only **25%** (`139/565`; `edit: 159, write: 75, bash: 157`). Those `+189` extra round-trip tool calls drove most of the `+11.3M` cache-read replay (`37.73M` vs. `26.40M`) — and note the Phase 2 gap was much smaller (`$4.02` vs. `$3.63`, `+11%`) than `v1.0` (`$4.34` vs. `$3.27`, `+33%`).
  3. **Redundant closeout full-suite pass (`+$0.30 / +3.7m`):** Because `sspc-change-close` required a *fresh* full BDD pass even when `impl` had just run a full BDD pass on the exact same tree minutes earlier, `gpt-6.2-sol` paid for a second full build + 80–90 scenario Playwright run at closeout.
- **Concrete refinement takeaway:** Keep self-contained `.feature` files + targeted runs + merged `runtime-edges.json` in `sspc-behaviors` (huge win on weaker/local models, richer test suite on frontier models), and **tighten `sspc-change-close` so it only re-runs the full BDD suite if the last run was targeted or if files changed since the last full pass** — avoiding the redundant double full-suite run on fast frontier models.


---

## Round 2 V3 Architecture Head-to-Head — SDD V3 Only (`sdd-v3-sol62`) vs. SDD V3 + SourceSpec V3 (`sdd-sourcespec-v3-sol62`, `gpt-6.2-sol` Medium)

_12/16/2026_

- **Setup:** Two fresh, physically isolated repos cloned from the exact same Round 2 starter commit (`87a1cb4` stripped of V2 skills/config) and run in parallel on `openai / gpt-6.2-sol` (`--thinking medium`) against the exact same de-hinted behavioral PRD & stories (`user-stories-behavioral/01`–`09`), strict PO neutrality from `product-owner-answers.md`, and **zero acceptance harness edits** (`0` compactions on both arms; moved to `implementations/sdd-v3-sol62` and `implementations/sdd-sourcespec-v3-sol62` after completion):
  - **Arm 1 — `sdd-v3-sol62` (SDD V3 only):** Initialized via `sdd init --delivery-only` (`solutions/sdd-skills@a9f75b3`: `sdd-reconcile`, `sdd-change`, `sdd-implementation`, `sdd-behavior`, `sdd-close`, `sdd-adr`). **Zero** `.sourcespec/`, zero `sourcespec` skill, zero `sourcespec` CLI on `PATH`.
  - **Arm 2 — `sdd-sourcespec-v3-sol62` (SDD V3 + SourceSpec V3):** Initialized via both `sdd init --delivery-only` (`a9f75b3`) and `sourcespec init --skill` (`solutions/sourcespec@14e1478`: standalone CLI with `list`/`inspect`/`impact`, official `@cucumber/gherkin` parser, and single thin `sourcespec` skill).
- **Transient network notes:** On Story 08, Arm 1 hit one transient OpenAI 503 and Arm 2 hit one transient `UND_ERR_SOCKET`; both resumed cleanly in the exact same Pi session. On Arm 2 Story 09's initial full UAT run (while Arm 1's 81-scenario BDD suite was pegging CPU), two Story 06 tests timed out on `Edit book` while all three new Story 09 tests passed; re-running Arm 2's full 46-test UAT suite with zero CPU contention passed **46/46** with zero code edits.

### Per-Story Comparison — `sdd-v3-sol62` vs. `sdd-sourcespec-v3-sol62` (`gpt-6.2-sol` Medium)

| Story | **Arm 1: `sdd-v3-sol62` (SDD V3 only)** | **Arm 2: `sdd-sourcespec-v3-sol62` (SDD V3 + SourceSpec V3)** |
| --- | --- | --- |
| **Story 1** | **11/11 1st pass** · `$0.44` · 43t · 11m 08s _(8 Vitest + 13 BDD)_ | **11/11 1st pass** · `$0.59` · 64t · 12m 31s _(16 Vitest + 16 BDD; `list`×4, `inspect`×4 wiring `runtime-edges.json`)_ |
| **Story 2** | 18/19 → 19/19 _(delete dialog ARIA role)_ · `$0.70` · 48t · 16m 46s _(16 Vitest + 34 BDD)_ | 18/19 → 19/19 _(delete dialog ARIA role)_ · `$0.70` · 55t · 14m 47s _(22 Vitest + 32 BDD)_ |
| **Story 3** | **24/24 1st pass** · `$0.60` · 44t · 15m 29s _(21 Vitest + 42 BDD)_ | **24/24 1st pass** · `$0.62` · 46t · 12m 14s _(29 Vitest + 42 BDD)_ |
| **Story 4** | 28/29 → 29/29 _(text-only review)_ · `$0.66` · 48t · 15m 09s _(26 Vitest + 52 BDD)_ | 28/29 → 29/29 _(text-only review)_ · `$0.84` · 70t · 14m 37s _(36 Vitest + 55 BDD)_ |
| **Story 5** | **32/32 1st pass** · `$0.64` · 50t · 13m 45s _(29 Vitest + 57 BDD)_ | **32/32 1st pass** · `$0.63` · 43t · 11m 47s _(40 Vitest + 66 BDD)_ |
| **Story 6** | **36/36 1st pass** · `$0.76` · 63t · 16m 03s _(32 Vitest + 63 BDD)_ | **36/36 1st pass** · `$1.05` · 81t · 18m 53s _(43 Vitest + 73 BDD; closeout caught shelf/tag UI race)_ |
| **Story 7** | 38/40 → 40/40 _(`Start Re-Read` button inside shelf `<form>`)_ · `$1.01` · 76t · 20m 48s _(35 Vitest + 72 BDD)_ | 38/40 → 40/40 _(`Start Re-Read` button inside shelf `<form>`)_ · **`$0.87` · 59t · 16m 42s** _(46 Vitest + 79 BDD; `impact ShelfEntry`)_ |
| **Story 8** | **43/43 1st pass** · `$0.72` · 57t · 14m 48s _(41 Vitest + 77 BDD)_ | **43/43 1st pass** · `$0.81` · 62t · 15m 59s _(51 Vitest + 83 BDD)_ |
| **Story 9** | **46/46 1st pass** · **`$0.80` · 52t** · 24m 13s _(44 Vitest + 81 BDD)_ | **46/46 1st pass** · `$0.97` · 75t · 22m 14s _(55 Vitest + 88 BDD; `impact ReadSession.status`, `impact Book.pageCount`, `inspect goal`)_ |
| **`v1.0` (S1–S5)** | **`$3.05` · 233t · 72m 17s** _(3/5 1st pass; 4/5 functional)_ | `$3.37` · 278t · 65m 56s _(3/5 1st pass; 4/5 functional)_ |
| **Phase 2 (S6–S9)** | **`$3.29` · 248t · 75m 52s** _(3/4 1st pass; 4/4 functional!)_ | `$3.71` · 277t · 73m 48s _(3/4 1st pass; 4/4 functional!)_ |
| **Full 9-Story Total** | **`$6.34` · 481t / 441c · 148m 10s** _(6/9 1st; **8/9 functional**, 0 reg)_ | **`$7.08` · 555t / 515c · 139m 44s** _(6/9 1st; **8/9 functional**, 0 reg)_ |

### Cumulative 6-Way Comparison on `gpt-6.2-sol` (Medium, Stories 1–9)

| Run | UAT | 1st-Pass (S1–S9) | UAT Repairs | PO Qs | Turns / Calls | Active Time | Uncached / Cache / Out | Cost ($) | Final Prod LOC (CSS) | Final Own Suite |
| --- | --- | --- | --: | --- | --: | --: | --- | --: | --: | --- |
| **control-r2-sol62** | 46/46 | 7/9 (S4, S7) | 2 | 0/9 | 158 / 147 | 43m 47s | 574.6k / 5.30M / 100.9k | `$2.69` | 3,222 (360) | 32 Vitest (0 browser) |
| **sdd-v3-sol62 (V3 SDD only)** | **46/46** | **6/9** _(8/9 func: S2 role, S4 text-only, S7 btn-in-form)_ | 3 _(1 func)_ | **9/9** | 481 / 441 | 148m 10s | **777.5k** / **24.78M** / 231.0k | **`$6.34`** | 3,484 (234) | 44 Vitest + **81 BDD** |
| **sourcespec-r2-sol62 (V2 base)** | 46/46 | 7/9 (S4, S9) | 2 | 8/9 | 415 / 376 | 123m 35s | 990.9k / 26.40M / 228.2k | `$6.90` | **2,889** (174) | 33 Vitest + 85 BDD |
| **sdd-sourcespec-v3-sol62 (V3 SDD+SS)** | **46/46** | **6/9** _(8/9 func: S2 role, S4 text-only, S7 btn-in-form)_ | 3 _(1 func)_ | **9/9** | 555 / 515 | 139m 44s | **822.2k** / 30.34M / 240.0k | `$7.08` | 3,235 (127) | 55 Vitest + **88 BDD** |
| **sourcespec-r2-refined-sol62 (V2 ref)** | 46/46 | 7/9 (S4, S9) | 2 | 9/9 | 603 / 565 | 153m 03s | 948.6k / 37.73M / 269.3k | `$8.36` | 3,264 (247) | 57 Vitest + 90 BDD |
| **openspec-r2-sol62** | 46/46 | 5/9 (S4, S7–S9) | 4 | 1/9 | 573 / 533 | 119m 10s | 1.30M / 39.86M / 238.6k | `$8.96` | 3,648 (184) | 107 Vitest (0 browser) |

### Phase Breakdown — V2 vs. V3 (`gpt-6.2-sol` Medium, 9 Stories)

| Phase | V2 Base (`sourcespec-r2`) | V2 Refined (`sourcespec-r2-ref`) | **V3 SDD Only (`sdd-v3`)** | **V3 SDD + SourceSpec (`sdd-sourcespec-v3`)** |
| --- | --- | --- | --- | --- |
| **Proposal (`sdd-change`)** | 64t · `$1.03` · 9.4m | 74t · `$0.75` · 9.6m | **51t · `$0.51` · 6.1m** | **57t · `$0.56` · 6.4m** |
| **Brief (`sdd-implementation`)** | 83t · `$1.07` · 14.2m | 94t · `$1.16` · 15.7m | **67t · `$0.77` · 12.0m** | **73t · `$0.82` · 13.4m** |
| **Impl + BDD (`sdd-behavior`)** | 192t · `$3.51` · 78.4m | 333t · `$4.84` · 102.5m | **268t · `$3.70` · 101.8m** _(20 full / 30 tgt)_ | 314t · `$4.12` · 93.4m _(24 full / 13 tgt)_ |
| **UAT Repairs** | 26t · `$0.51` · 8.2m _(2)_ | 33t · `$0.51` · 8.2m _(2)_ | **25t · `$0.40` · 10.2m** _(3)_ | **29t · `$0.39` · 8.0m** _(3)_ |
| **Closeout (`sdd-close`)** | 50t · `$0.79` · 13.3m | 69t · `$1.09` · 17.0m | 70t · `$0.96` · 18.0m | 82t · `$1.19` · 18.5m |
| **Total** | 415t · `$6.90` · 123.6m | 603t · `$8.36` · 153.1m | **481t · `$6.34` · 148.2m** | 555t · `$7.08` · 139.7m |

### Key Takeaways from the V3 Head-to-Head

1. **V3 SDD-only (`$6.34`) is the lowest-cost full-BDD run recorded on `gpt-6.2-sol`:**
   - **-24% cheaper (`-$2.02`)** than V2 refined (`$8.36`), **-8% cheaper (`-$0.56`)** than V2 baseline (`$6.90`), and **-29% cheaper (`-$2.62`)** than OpenSpec (`$8.96`), with the **lowest uncached input (`777.5k`)** of any spec-driven run.
   - Lean V3 skills (`41–62` lines each) cut Proposal + Brief cost by **~39%** (`$1.28` on SDD-only and `$1.38` on SDD+SourceSpec vs. `$2.10` V2 baseline and `$1.91` V2 refined), and `sdd-close` successfully reused unchanged candidate verification on multiple stories (`44–63s` closeouts when no files changed).
2. **BDD Example Mapping (`old → new` + distinguishing concrete examples) solved Story 09 cold on BOTH arms (`2/2` first-pass):**
   - Both V2 runs previously missed Story 09's restarted-DNF / distinct-book rating rules on first pass. Under V3, **both** arms proactively surfaced the exact distinguishing examples (e.g., two finishes of a 5-star book + one finish of a 2-star book = `3.50` vs. `4.00`; undated legacy DNFs excluded; restarted DNF rating stays excluded while `reading`) and passed **46/46 on the first pass** with zero regressions and zero scenario weakening (`base..candidate` diff audits clean across all 18 closeouts).
   - Across all 9 stories, both arms had **only 1 genuine functional miss** (Story 04 text-only review, **8/9 functional first-pass**). The other two repairs were identical UI/harness semantics issues on both arms: Story 02 missing `role="dialog"`/`role="alertdialog"` on an inline delete confirmation panel, and Story 07 placing `<button type="button">Start Re-Read</button>` inside the main shelf `<form>` (tripping the harness's `isInsideRereadForm` check).
3. **SDD V3 only (`$6.34`) vs. SDD V3 + SourceSpec V3 (`$7.08`, `+$0.74` / `+11.7%`):**
   - On a ~3,300 LOC codebase, SDD V3 alone delivered identical functional quality (`46/46`, exact same 3 repairs) at lower cost (`$6.34` vs. `$7.08`), fewer turns (`481` vs. `555`), and lower token replay (`24.78M` vs. `30.34M` cache read), while SDD+SourceSpec ran **8.4m faster** in active time (`139m 44s` vs. `148m 10s`), shipped a slightly larger test suite (**55 Vitest + 88 BDD** vs. 44 Vitest + 81 BDD), and produced slightly tighter prod LOC (**3,235** vs. 3,484).
   - **How Arm 2 used V3 SourceSpec (`12` CLI calls total):** Arm 2 wisely skipped SourceSpec on Stories 02–06 and 08 (direct reads were faster), spent `+$0.15` on Story 01 wiring & verifying per-feature `.sourcespec/cache/runtime-edges.json` (`72` scenarios captured across 10 features), and reached for **`sourcespec impact`** on the two deepest cross-feature stories — **Story 07** (`impact ShelfEntry` → 24 candidate Rules across 6 features, where Arm 2 beat Arm 1 by `-$0.13` and `-17t`) and **Story 09** (`impact ReadSession.status` → 11 candidate Rules + `+32 hub-only scenarios` summarized cleanly, `impact Book.pageCount`, `inspect GET /api/my-library/goal/:year`).
   - **Architecture validation:** Keeping SDD and SourceSpec **completely independent packages** paid off empirically — SDD V3 stands cleanly on its own (beating every prior spec-driven run on cost and uncached tokens), while SourceSpec V3 adds targeted cross-feature blast-radius queries (`impact`) without polluting SDD skills or forcing overhead on simple stories.
4. **Final codebase footprints:**
   - **`sdd-v3-sol62`:** **3,484 prod LOC** (`src/` 1,628 TS/TSX + 234 CSS; `server/` 1,405; `prisma/` 217) + **2,763 test/step LOC** (1,106 Vitest across 8 files / 44 tests + 1,657 BDD steps) + **1,263 `.feature` LOC** (9 files / **81 BDD scenarios**) + **849 archived change/brief LOC** (18 files).
   - **`sdd-sourcespec-v3-sol62`:** **3,235 prod LOC** (`src/` 1,602 TS/TSX + 127 CSS; `server/` 1,265; `prisma/` 241) + **2,259 test/step LOC** (1,028 Vitest across 7 files / 55 tests + 1,231 BDD steps) + **1,666 `.feature` LOC** (10 files / **88 BDD scenarios**; 72 captured in `runtime-edges.json`) + **845 archived change/brief LOC** (18 files).
