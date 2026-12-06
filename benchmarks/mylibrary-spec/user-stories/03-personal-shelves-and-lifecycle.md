# Story 03 — Personal Shelves & Reading Lifecycle

**Phase:** v1 Build-Up  
**Builds on:** Stories 01–02

## Goal
Allow each reader (and librarian, acting on their own shelf) to add catalog books to their personal shelf, track reading progress across the reading lifecycle (`want-to-read`, `reading`, `finished`, `dnf`), enforce strict `DNF` requirements, and protect catalog books that are in use on any reader's shelf.

## Required Behavior
- **Shelf membership:**
  - From a book's detail page (`/books/:isbn13`), a signed-in user can add the book to their personal shelf with an initial status (`want-to-read`, `reading`, `finished`, or `dnf`), update that shelf entry's status and progress, or remove the book from their shelf (with confirmation).
  - A user has at most one active shelf entry per book in v1.
- **Reading status lifecycle & progress:**
  - `want-to-read`: queued for future reading (no progress required).
  - `reading`: tracks current progress (page number between `0` and the book's page count, or percentage `0–100`).
  - `finished`: records completion date (defaults to today if omitted) and sets/reflects completed progress.
  - `dnf` (**Strict `DNF` semantics, server-enforced**): transitioning to or creating a `dnf` entry **requires** both where the reader stopped (page number or percentage) and a non-empty brief reason. Submitting `dnf` without either field is rejected on the server with field-level validation errors while preserving user input.
- **Row-level ownership (server-enforced):**
  - Users can only view/edit/delete their own shelf entries and progress notes.
  - Server operations attempting to read or mutate another user's shelf entry are rejected (`403` or `404` without leaking data).
- **Protected catalog deletion (completing the Story 02 invariant):**
  - If *any* reader has a book on their shelf (in any status, including `dnf`), a librarian attempting to delete that canonical book must be blocked on the server with a clear conflict error (`409`) explaining that the book is referenced by reader shelves.
  - Once all readers remove the book from their shelves, a librarian can delete it cleanly.

## Edge Cases
- Entering a current page greater than the book's total page count (or negative) is rejected with an inline validation error.
- Reader A adding a book to their shelf does not show up on Reader B's shelf, and Reader B cannot modify Reader A's shelf entry.
- Switching from `reading` to `dnf` prompts for stopping point and reason, and refuses to save until both are provided.

## Observable UI & Route Contract
- Shelf status selector, progress inputs, `dnf` stopping-point + reason inputs, and remove-from-shelf action (with confirmation dialog) are accessible on `/books/:isbn13` with clear feedback on save and error.
