# Story 06 — Personal Reader Tags & Canonical Content Warnings

**Phase:** Post-v1 Evolution *(Local + Catalog-Filtering Feature)*  
**Builds on:** `v1.0` (Stories 01–05)

## Goal
Let readers organize their own shelf entries with private custom tags, and let librarians attach canonical content warnings to catalog books so all readers can see warnings on book pages and exclude specific warnings while browsing `/catalog`.

## Required Behavior
- **Private reader tags:**
  - On `/books/:isbn13` (when a book is on the signed-in user's shelf), the user can add and remove personal tags (trimmed, case-insensitively deduplicated per shelf entry, max length enforced, blank tags rejected).
  - Personal tags are **private to the owning user**: Reader B never sees Reader A's tags on `/books/:isbn13` or `/my-library`, and cannot modify them (`403` on the server).
  - `/my-library` supports filtering by personal tag alongside existing status, search, and sort controls, with the active tag filter synced in URL query parameters.
- **Canonical content warnings (librarian-curated):**
  - Only `librarian` users can add or remove content warnings on a canonical book (from `/books/:isbn13` or the librarian edit view). `reader` attempts to mutate canonical content warnings are rejected on the server (`403`).
  - Content warnings are trimmed, case-insensitively deduplicated per book, and visible to all signed-in users on `/books/:isbn13`.
  - `/catalog` adds an "Exclude content warnings" filter allowing users to hide books carrying selected warning(s), synced with URL query parameters alongside search, sort, and pagination.

## Edge Cases
- Adding `"Cozy"` and `"cozy"` to the same shelf entry stores only one normalized/deduplicated tag rather than two duplicates.
- Excluding a content warning on `/catalog` resets pagination to page 1 (or avoids stranding the user on an empty high page number) and preserves the filter across page reloads.
- Removing a book from a reader's shelf removes that reader's private tags for that shelf entry without affecting canonical content warnings on the book.

## Must Preserve
- Existing `/catalog` search, sort, pagination, and ISBN lookup/fallback behavior (Story 02).
- Protected catalog deletion when referenced by any shelf (Story 03).
- Existing `/my-library` status/search/sort URL sync and Annual Reading Goal calculations (Story 05).

## Observable UI & Route Contract
- Accessible tag management controls on `/books/:isbn13` (for shelved books) and tag filter control on `/my-library` (URL-synced).
- Accessible content-warning list on `/books/:isbn13`, librarian-only warning editor, and exclude-warning filter on `/catalog` (URL-synced).
