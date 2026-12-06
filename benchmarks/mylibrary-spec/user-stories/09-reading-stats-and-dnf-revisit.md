# Story 09 — Personal Reading Stats & `DNF` Re-Start Lifecycle

**Phase:** Post-v1 Evolution *(Analytics + Subtle Lifecycle Edge Case)*  
**Builds on:** Stories 01–08

## Goal
Add a personal yearly reading statistics view (`/my-library/stats`) and support re-starting a previously abandoned (`dnf`) book so readers can eventually finish it—preserving `dnf` history while properly updating goals, public ratings, and page totals without double-counting.

## Required Behavior
- **Personal reading statistics (`/my-library/stats`):**
  - Displays year-selectable stats (URL-synced `?year=YYYY`, defaulting to current year) scoped strictly to the signed-in user:
    - **Books finished:** Total completed reads (including re-reads) finished in the selected year (must match the Annual Reading Goal completed count from Story 07).
    - **Total pages read (finished):** Sum of canonical book page counts across those finished reads in the selected year.
    - **Average personal rating:** Average of the user's ratings across books finished in the selected year (or a clear "No rated books" state when none are rated).
    - **`DNF` summary (kept strictly separate):** Count of `dnf` sessions recorded in the selected year and total pages read prior to stopping (if recorded as a percentage, converted consistently using the book's page count). `DNF` counts and `DNF` pages must **never** be merged into "Books finished" or "Total pages read (finished)".
  - Empty years display clear zero/empty states without `NaN` or division-by-zero errors.
- **Re-starting a `DNF` book (`dnf → reading → finished`):**
  - If a reader previously marked a book `dnf`, they can start a new reading attempt on `/books/:isbn13` (transitioning their active status back to `reading` and later to `finished`) while keeping the historical `dnf` session visible in their personal read history.
  - While the re-started attempt is still `reading`: the book still does **not** count toward the Annual Reading Goal or finished stats, and its rating remains excluded from the public average (assuming no prior completed read exists).
  - Once the re-started attempt is marked `finished`:
    - The new completion **does** count toward the completion year's Annual Reading Goal and finished stats.
    - The user's rating (if present and not hidden by moderation) **now counts** in the book's public average rating and public rating count.
    - The earlier historical `dnf` session remains in personal history and in its year's separate `DNF` summary without double-counting into finished books or finished pages.

## Edge Cases
- Reader A marks a 400-page book `dnf` at page `120` in 2026 (with personal rating `2.00`): 2026 stats show `0` finished books, `0` finished pages, `1` DNF, `120` DNF pages; public book average excludes the `2.00` rating. Reader A later re-starts the book, finishes it in 2026, and updates their rating to `4.25`: 2026 stats now show `1` finished book, `400` finished pages, `1` historical DNF (`120` DNF pages, separate); 2026 goal increments to `1`; public book average now includes `4.25`.
- Reader A cannot view Reader B's stats via URL or server request (`403` / scoped strictly to current session user).
- If a book's rating was hidden by librarian moderation (Story 08), finishing a re-start or re-read does **not** bypass moderation to make the hidden rating public again.

## Must Preserve
- Strict `DNF` validation (stopping point + reason required) on new `dnf` transitions (Story 03).
- Protected catalog deletion when any shelf entry, finished read, or historical `dnf` session references the book (Stories 02, 03, 07).
- Hidden-review exclusion from public averages (Story 08).
- Annual Reading Goal parity with `/my-library` (Stories 05 & 07).

## Observable UI & Route Contract
- Route: `/my-library/stats` (reachable from `/my-library` or `<nav>`, with URL-synced `?year=YYYY` selector).
- Clear, distinct labeled readouts for finished books, finished pages, average personal rating, and separate `DNF` count/pages.
- Accessible "Start Reading Again" / re-start control on `/books/:isbn13` for a user's `dnf` book.
