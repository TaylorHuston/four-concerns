# Story 08 — Review Flagging & Librarian Moderation

**Phase:** Post-v1 Evolution *(Cross-Role Workflow + Public-Average Side Effect)*  
**Builds on:** Stories 01–07

## Goal
Allow readers to flag community reviews for moderation and give librarians a moderation queue to dismiss flags or hide offending reviews, removing hidden reviews' text and ratings from public book averages.

## Required Behavior
- **Flagging reviews (`reader` or `librarian`):**
  - On `/books/:isbn13`, a signed-in user can flag another user's visible review by supplying a required non-empty reason.
  - Server enforces that a user **cannot** flag their own review (`400` or `403`) and **cannot** submit duplicate open flags on the same review (`409`).
- **Moderation queue (`/moderation`, librarian-only):**
  - Only `librarian` users can access `/moderation` and invoke moderation actions; `reader` attempts to open `/moderation` or call moderation operations are rejected on the server (`403`) and show an unauthorized state in the UI.
  - The navigation shell displays a `Moderation` link for `librarian` users only.
  - Each open flag in `/moderation` shows the book link (`/books/:isbn13`), flagged review text/rating, flag reason(s), and actions to **Dismiss Flag** or **Hide Review**.
- **Hiding a review & cross-cutting rating exclusion (server-enforced):**
  - Hiding a review requires a confirmation dialog and a non-empty moderation reason.
  - Once hidden:
    - Other readers no longer see the hidden review's text on `/books/:isbn13` (either omitted or replaced with a concise moderated/hidden notice).
    - The hidden review's **numeric rating is immediately excluded** from the book's public average rating and public rating count on both `/books/:isbn13` and `/catalog`.
    - The original review author still sees a clear notice on `/books/:isbn13` that their review was hidden by moderation (and cannot bypass moderation merely by editing the hidden text back into public view without librarian action).
  - Dismissing a flag resolves the open flag(s) and leaves the review and its rating public and unchanged.

## Edge Cases
- Book X has two public ratings: Reader A (`5.00`) and Reader B (`1.00`, public average `3.00`, 2 ratings). Reader A flags Reader B's review; a librarian hides Reader B's review. Public average immediately becomes `5.00` (1 rating) on both `/books/:isbn13` and `/catalog`.
- Reader A tries to flag Reader A's own review via direct server call: rejected cleanly.
- Submitting a flag or hide action with a blank reason is rejected with inline validation.

## Must Preserve
- Existing quarter-star rating rules, `DNF` rating exclusion, and one-rating-per-reader re-read semantics (Stories 04 & 07).
- Reader ownership rules for editing/deleting own non-hidden reviews (Story 04).
- Protected catalog deletion and Annual Reading Goal counting—hiding a review must **not** erase the reader's shelf entry or reduce their finished-book goal count (Stories 03, 05, 07).

## Observable UI & Route Contract
- Route: `/moderation` (librarian-only, linked from `<nav>` only when signed in as a `librarian`).
- Accessible `Flag` control (with reason input) on other users' reviews on `/books/:isbn13`, and accessible `Dismiss` / `Hide Review` controls (with confirmation dialog and reason input) on `/moderation`.
