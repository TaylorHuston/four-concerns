# Story 07 — Re-Reads & Multi-Completion Goal Semantics

**Phase:** Post-v1 Evolution *(Cross-Cutting Invariant Change)*  
**Builds on:** Stories 01–06

## Goal
Allow readers to log multiple reads (re-reads) of a book they have already finished without overwriting earlier completion history, and update Annual Reading Goal counting so every completed read counts in the year it was finished while keeping public ratings strictly one-per-reader-per-book.

## Required Behavior
- **Logging re-reads:**
  - When a signed-in user has previously finished a book, they can start a new read session (re-read) on `/books/:isbn13` (`reading`, `finished`, or `dnf`) while preserving prior completed read records (with their completion dates).
  - The book detail page displays the user's own read history for that book (each completed or `dnf` session with dates/stopping info).
  - A `dnf` re-read must still enforce strict `DNF` requirements (stopping point + brief reason) on the server.
- **Updated Annual Reading Goal counting (cross-cutting change, server-enforced):**
  - Each `finished` read session (original read or re-read) whose completion date falls in calendar year `Y` counts as `+1` toward year `Y`'s Annual Reading Goal.
  - Finishing a book in 2025 and re-reading it to completion in 2026 counts in **both** 2025 and 2026.
  - Completing the same book twice in the same calendar year counts as `2` toward that year's goal.
  - `dnf` sessions (whether initial reads or re-reads) **never** count toward any year's Annual Reading Goal.
- **Single public rating per reader per book (preserved invariant, server-enforced):**
  - Logging one or more re-reads does **not** let a reader contribute multiple ratings to a book's public average rating or public rating count; each reader contributes at most one public rating per book.
  - If a reader has at least one `finished` read of a book and later abandons a re-read as `dnf`, their existing rating for the finished book remains eligible for the public average (only books whose *only* logged outcome is `dnf` with no completed read remain excluded—clarifying the Story 04 rule for re-reads).
- **Protected deletion & ownership:**
  - Row-level ownership applies to all read sessions (users cannot view or edit another user's read history).
  - A canonical book referenced by *any* shelf entry or read session remains protected from librarian deletion (`409`).

## Edge Cases
- Reader A finishes Book X on `2025-11-10` and finishes a re-read of Book X on `2026-03-15`, with a 2026 goal of `5`: 2026 goal shows `1 of 5`, 2025 goal shows `1`, and Book X's public rating count for Reader A stays `1`.
- Reader A abandons a re-read of Book X as `dnf` without providing a reason: rejected on the server; earlier finished read remains intact.
- Deleting a single completed re-read session immediately recalculates the affected year's Annual Reading Goal.

## Must Preserve
- Quarter-star rating validation (`0.25`–`5.00`) and `DNF`-only rating exclusion (Story 04).
- Private reader tags and canonical content warnings (Story 06).
- `/my-library` status/tag/search/sort URL state (Stories 05–06) without showing duplicate broken rows for a single book.

## Observable UI & Route Contract
- Accessible "Start Re-Read" / read-history section on `/books/:isbn13` showing completion dates and session statuses, plus updated goal counts on `/my-library`.
