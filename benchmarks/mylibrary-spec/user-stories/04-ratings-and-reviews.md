# Story 04 — Quarter-Star Ratings & Community Reviews

**Phase:** v1 Build-Up  
**Builds on:** Stories 01–03

## Goal
Allow readers to rate books with strict quarter-star precision (`0.25` to `5.00`) and write optional community reviews on book detail pages, while computing accurate public rating averages that strictly exclude `DNF` entries.

## Required Behavior
- **Quarter-star rating validation (server-enforced):**
  - Ratings are optional, and when provided must be multiples of `0.25` from `0.25` through `5.00` inclusive (e.g., `0.25`, `3.25`, `4.75`, `5.00`).
  - Invalid values (e.g., `0`, `-1`, `3.3`, `4.1`, `5.25`, `5.5`) are rejected on the server with a clear validation error.
- **Reviews & ownership:**
  - A signed-in user can create, edit, or delete their own rating and optional written review for a book on `/books/:isbn13` (deleting requires a confirmation dialog).
  - Each user has at most one review/rating per book.
  - Readers cannot edit or delete another reader's review; server rejects unauthorized mutations (`403`).
- **Public community display & `DNF` exclusion (server-enforced):**
  - `/books/:isbn13` displays community reviews along with the book's **public average rating** and **public rating count** (also surfaced on `/catalog` book cards).
  - **Strict `DNF` exclusion:** If a reader's shelf status for a book is `dnf`, their rating **must be excluded** from the book's public average rating and public rating count—even if they recorded a personal rating on their entry.
  - Changing a rated book's status from `finished` to `dnf` immediately removes that rating from the public average and count (and switching away from `dnf` to `finished` includes it again).
  - Books with zero qualifying public ratings display a clear unrated / "No ratings yet" state rather than `0.00` or `NaN`.

## Edge Cases
- Reader A finishes a book and rates it `4.50`; Reader B marks the same book `dnf` and records a personal rating of `1.00`. The book's public average must remain `4.50` (1 rating), not `2.75`.
- Submitting a rating of `3.30` directly to the server is rejected without altering existing data.
- Submitting a written review without a numeric rating succeeds and appears in community reviews without skewing the public rating count or average.

## Observable UI & Route Contract
- Accessible rating input/control (supporting quarter-star values), review text area, edit/delete actions (with confirmation dialog), public average + rating count readout, and review list on `/books/:isbn13`.
- Public average rating (or unrated indicator) visible on `/catalog` items.
