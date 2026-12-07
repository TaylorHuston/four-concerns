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
- **Reduce `functions-catalog.yaml` noise (`sspc-functions`):**
  - Exclude or collapse anonymous inline callbacks (`name: null`, currently 74% of entries) so the catalog focuses on named modules, routes, handlers, and components rather than ballooning to 2.3× the app's size.
  - Classify BDD/E2E directories like `features/` as `test` instead of `unclassified`.
  - Resolve `tsconfig.json` `typeRoots` relative to `--app` rather than `process.cwd()`.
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

### Cumulative Metrics Through Story 7 (via `collect-metrics.mjs`)

| Run | Sessions | Prompts | Turns | Tool Calls | Active Time | Uncached In | Cache Read | Output | Cost ($) | App & Test Diff | Specs & Workflow Diff |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --- | --- |
| **control-sol62** | 8 | 18 | 175 | 157 | 42m 15s | 605.6k | 6.55M | 94.0k | $2.81 | 41f (+3,521 / -16) | 1f (+1 / -0) |
| **sourcespec-sol62** | 8 | 52 | 396 | 351 | 89m 39s | 864.4k | 24.79M | 181.9k | $5.94 | 36f (+4,020 / -27) | 40f (+10,857 / -0) |
| **openspec-sol62** | 8 | 65 | 642 | 587 | 101m 56s | 1.33M | 49.63M | 200.5k | $9.57 | 44f (+3,886 / -12) | 55f (+2,144 / -0) |
