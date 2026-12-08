# Round 2 — Product Owner Answer Key (Hidden from Agents Upfront)

**How to use:** Never feed this file to any agent upfront. Only answer a specific rule below if an agent explicitly pauses and asks a clarifying question about it before coding. Keep answers brief, natural, and identical across Control, SourceSpec, and OpenSpec.

---

## Story 01 — Sign-In & App Shell
- **Signed-in user visiting `/login`:** Redirect them to `/catalog`.
- **Unauthenticated visitor on `/catalog` or `/my-library`:** Redirect to `/login` in UI; reject protected API calls with `401`.
- **Invalid credentials:** Show an inline error and keep the entered email in the form.
- **Blank submit:** Show field-level validation errors without crashing.
- **In-flight submit:** Disable duplicate submission while sign-in is pending.
- **Unknown route / forbidden view:** Clear 404 Not Found / 403 Forbidden state rather than crashing.

## Story 02 — Shared Book Catalog & Adding Books by ISBN
- **ISBN validation & normalization:** Strip spaces/hyphens, validate ISBN-10 and ISBN-13 checksums on the server (reject invalid checksums before calling external service), normalize valid ISBN-10 (including trailing `X`) to canonical ISBN-13, reject duplicate ISBN-13s.
- **Local hit vs. miss:** Local hit returns/navigates to the existing book with zero external API calls. Only misses call `{ISBN_API_BASE_URL}/isbn/{isbn13}.json`.
- **External 404 / 5xx / timeout:** Never crash; show a non-blocking notice and a manual book-creation form pre-filled with the normalized ISBN-13 (preserving entered values on validation errors).
- **Empty search:** Show a clear empty state.
- **Nonexistent `/books/:isbn13` or deleted book:** Show a 404 Not Found state.
- **Librarian-only controls:** Readers cannot see or invoke Edit Metadata / Delete Book (server rejects with `403`). Delete requires a confirmation dialog.

## Story 03 — Personal Reading Shelves & Progress
- **Shelf states & validation:**
  - `want-to-read`: no progress required.
  - `reading`: page number `0`..`book.pageCount` (whole numbers) or percentage `0`..`100` (decimals ok); reject out-of-bounds server-side while preserving input.
  - `finished`: completion date defaults to today if omitted.
  - `dnf`: requires **both** a valid stopping point (page or percent, `0` is valid) AND a non-empty reason (server-enforced; preserve draft on failure).
- **Remove from shelf:** Requires a confirmation dialog.
- **Book deletion conflict:** If *any* reader has the book on their shelf (any status including `dnf`), librarian deletion fails with `409 Conflict` and a clear error; succeeds once all readers remove it.
- **Row-level ownership:** Users cannot read or mutate another user's shelf entry (`403`/`404`, no data leakage).

## Story 04 — Quarter-Star Ratings & Community Reviews
- **Quarter-star validation:** Optional; when provided, strictly multiples of `0.25` from `0.25` through `5.00` inclusive (`0`, `-1`, `3.3`, `5.25` rejected on the server without altering saved data).
- **Text-only review:** Allowed without a numeric rating; appears in community reviews without changing public rating count/average.
- **Zero qualifying ratings:** Show a clear unrated / "No ratings yet" state (never `0.00` or `NaN`).
- **DNF exclusion toggle:** Switching a rated book `finished → dnf` immediately removes that rating from public summaries on both `/books/:isbn13` and `/catalog`; switching `dnf → finished` restores it.
- **Delete review:** Requires confirmation dialog; readers cannot edit/delete others' reviews (`403`).

## Story 05 — Personal Library & Annual Reading Goal
- **Goal target:** Positive whole number `>= 1` (reject `0`, negatives, decimals server-side while preserving previous goal); defaults to current calendar year.
- **Goal counting:** Counts only `finished` books whose completion date falls in that calendar year; `dnf` / `reading` / `want-to-read` never count; changing `finished → dnf` or removing a finished book immediately decrements the count.
- **Empty states:** Clear empty shelf / empty filter states.
- **Ownership:** Readers cannot view or change another user's goal.

## Story 06 — Personal Reader Tags & Canonical Content Warnings
- **Normalization & deduplication:** Trim whitespace, reject blank/overlong labels, deduplicate case-insensitively per shelf entry (tags) or per book (warnings) — e.g. `"Cozy"` and `"cozy"` store only one tag.
- **Shelf removal cleanup:** Removing a book from a reader's shelf removes that reader's private tags for that entry without touching canonical content warnings on the book.
- **Privacy:** Reader tags are private to the owner (`403` on cross-user mutation; never exposed in another user's view or leaked unnecessarily).
- **Catalog warning exclusion:** URL-synced alongside search/sort/pagination; toggling a warning exclusion resets pagination to page 1 so users aren't stranded on an empty page; readers cannot mutate warnings (`403`).

## Story 07 — Re-Reads & Multi-Completion Goals
- **Main shelf correction vs. Start Re-Read:** Keep the main shelf form able to edit/correct the current read (including `finished → dnf`, `finished → want-to-read`, `reading`, etc., so Story 04/05 corrections still work!), while **Start Re-Read** appends a new read session without overwriting earlier finishes.
- **DNF re-read rating eligibility:** If a reader has at least one retained `finished` read of a book and later marks a re-read `dnf`, their existing rating stays eligible for public summaries; only books with *no* completed read (DNF-only) are excluded.
- **Single-session deletion:** Deleting one finished session immediately recalculates that year's Annual Reading Goal.
- **My Library display:** Keep one row per book on `/my-library` (no duplicate broken rows for re-read books).
- **History privacy & 409 deletion protection:** Read history is strictly private to the owner; any book referenced by a shelf entry OR read session stays protected from librarian deletion (`409`).
- **DNF re-read validation:** Still requires stopping point + non-empty reason server-side.

## Story 08 — Review Flagging & Librarian Moderation
- **Self-flag & duplicate flags:** Users cannot flag their own review (`400`/`403`) and cannot submit duplicate open flags on the same review (`409`). Blank flag or hide reasons are rejected.
- **Multiple flags:** Dismiss resolves the selected flag (leaving the review public); Hide resolves all open flags on that review.
- **Hide confirmation & immediate rating update:** Hiding requires a confirmation dialog + non-empty reason and immediately excludes the rating from both `/books/:isbn13` and `/catalog`.
- **DNF-excluded ratings in moderation queue:** Keep DNF-excluded scores private to the author (queue shows review text and flag reasons, not an excluded score).
- **Hidden-review author restrictions:** Author sees the moderation notice and cannot edit, delete, or repost to bypass moderation while hidden.
- **Preserved shelf/goal:** Hiding a review never deletes the author's shelf entry or reduces their Annual Reading Goal count.

## Story 09 — Yearly Reading Stats & Revisiting DNF Books
- **Stats definitions:**
  - `Books finished`: must match the Annual Reading Goal count for the selected year (including re-reads).
  - `Total pages finished`: sum of canonical book page counts across finished sessions in that year (each finished session adds the book's page count).
  - `Average personal rating`: average across distinct rated books finished in that year (or "No rated books" / clean zero state with no `NaN`; owner's own rating counts even if hidden from public).
  - `DNF summary`: strictly separate count of DNF sessions in that year + pages read prior to stopping (percentages rounded consistently to whole pages using canonical page count; undated legacy DNFs don't get counted in a specific year unless dated).
- **DNF re-start (`Start Reading Again`):** Starts a fresh active `reading` attempt without overwriting the historical DNF session. While still `reading` (with no prior finish), the rating stays excluded from public summaries and finished counts; once finished, it counts toward the goal/stats and restores public rating eligibility **unless** hidden by librarian moderation (which stays hidden!).
- **Privacy & deletion protection:** Stats are strictly scoped to the signed-in user; books with finished or historical DNF sessions stay protected from librarian deletion (`409`).
