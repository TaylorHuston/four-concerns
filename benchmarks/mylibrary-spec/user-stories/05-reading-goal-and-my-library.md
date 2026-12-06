# Story 05 — Annual Reading Goal & Personal Library Views

**Phase:** v1 Build-Up *(completes `v1.0`)*  
**Builds on:** Stories 01–04

## Goal
Give each reader a dedicated personal library view (`/my-library`) with URL-synced filtering, searching, and sorting, plus a personal Annual Reading Goal that tracks finished books for a calendar year while excluding `DNF` entries.

## Required Behavior
- **Personal library view (`/my-library`):**
  - Displays only the signed-in user's own shelf entries with book title, author, reading status, progress (or stopping point/reason for `dnf`), personal rating if set, and a link to `/books/:isbn13`.
  - Supports filtering by reading status (`all`, `want-to-read`, `reading`, `finished`, `dnf`), searching by title/author, and sorting (at minimum by title, recently updated, and rating).
  - Filter, search, and sort controls sync with URL query parameters so reloading or opening a bookmarked `/my-library?...` link restores the same view.
  - Empty shelf or empty filter results display clear, helpful empty states.
- **Annual Reading Goal:**
  - Each reader can set or update a target count of finished books for a given calendar year (defaulting to the current year). Target must be a positive integer (`>= 1`), enforced on the server.
  - Displays progress toward the goal (e.g., `X of Y books finished` and percentage/progress indicator) for the selected year.
  - **Strict goal counting rules (server-enforced):**
    - Only books with status `finished` whose completion date falls in that calendar year count toward the goal.
    - Books marked `dnf`, `reading`, or `want-to-read` **never** count toward the goal.
    - Changing a book from `finished` to `dnf` (or removing it from the shelf) immediately decrements the annual goal progress.
- **Ownership:** Readers can only view and modify their own annual reading goals; cross-user goal access or mutation is rejected on the server.

## Edge Cases
- Reader A finishes 2 books in the current year and marks 1 book `dnf` in the same year, with a goal of `5`. Goal progress must show `2 of 5`, never `3 of 5`.
- Setting a goal target to `0`, `-3`, or a decimal (`4.5`) is rejected with a validation error while preserving the previous valid goal.
- Switching status filter on `/my-library` to `dnf` updates the URL, shows only `dnf` entries (with stopping point and reason), and persists across page reload.

## Observable UI & Route Contract
- Route: `/my-library` with URL-synced status filter, search, and sort query parameters.
- Accessible annual goal form/editor (year selector + target input + save control) and clear numeric progress display on `/my-library`.
