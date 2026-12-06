# Story 02 — Shared Book Catalog & ISBN Lookup

**Phase:** v1 Build-Up  
**Builds on:** Story 01 (`01-auth-and-shell.md`)

## Goal
Build the shared canonical book catalog with paginated browsing, search, sorting, cache-first ISBN lookup against the configured external service (with graceful manual fallback), and librarian-only metadata editing and protected deletion.

## Required Behavior
- **Seeded catalog & browsing (`/catalog`):**
  - The deterministic seed includes at least 12 canonical books (enough to exercise pagination), including the pinned books from `PRD.md`: `9780140449136` (*The Odyssey*, Homer, `541` pages, `1996`) and `9780441172719` (*Dune*, Frank Herbert, `688` pages, `1965`).
  - Signed-in users can browse paginated books, search by title, author, or ISBN, and sort (at minimum by title and publication year).
  - Search query, sort option, and current page sync with URL query parameters so reloading or sharing a `/catalog?...` URL restores the exact same view.
  - Empty search results render a clear empty state rather than a blank screen.
- **Book detail view (`/books/:isbn13`):**
  - Selecting a book opens `/books/:isbn13` showing canonical metadata (normalized ISBN-13, title, author(s), page count, publication year, optional synopsis, optional cover).
  - Requesting a nonexistent ISBN renders a proper `404` Not Found state.
- **Normalized ISBN validation & uniqueness (server-enforced):**
  - Inputs accept ISBN-10 or ISBN-13 with optional spaces or hyphens, strip formatting, and validate checksum digits on the server. Invalid ISBNs are rejected with an inline validation error.
  - Valid ISBN-10 inputs normalize to their canonical ISBN-13 equivalent before lookup or creation.
  - No two canonical books may share the same normalized ISBN-13; duplicate creation attempts are rejected cleanly on the server.
- **Cache-first ISBN lookup with graceful fallback:**
  - Any signed-in user (`reader` or `librarian`) can look up an ISBN to add a book.
  - The server checks the local catalog first. If the normalized ISBN-13 already exists locally, the app returns/navigates to that existing book **without** calling `{ISBN_API_BASE_URL}`.
  - Only on a local miss does the server call `GET {ISBN_API_BASE_URL}/isbn/{isbn13}.json`.
  - On `200 OK`, the returned metadata is used to create/save the canonical book (or pre-fill and save it) and open `/books/:isbn13`.
  - On `404 Not Found`, `5xx`, timeout, or network error from the external service, the app must **never** crash or block creation; it presents a manual book-creation form pre-filled with the normalized ISBN-13 and a clear non-blocking notice explaining why manual entry is shown.
- **Librarian curation & protected deletion:**
  - Only `librarian` users see and can invoke Edit Metadata and Delete Book controls on canonical books; `reader` attempts to edit or delete a catalog book are rejected on the server (`403`).
  - Deleting a book requires an explicit UI confirmation dialog.
  - Once deleted, navigating to `/books/:isbn13` returns a proper `404` Not Found state.
  - *(Protected deletion invariant: if any reader holds the book on a shelf—introduced in Story 03—deletion must be rejected with a clear conflict error.)*

## Edge Cases
- Entering `0-14-044913-2` (valid ISBN-10 with hyphens) normalizes to `9780140449136` and hits the local cache if `9780140449136` already exists.
- Entering an ISBN with a bad checksum (e.g., `9780140449130`) is rejected before calling the external ISBN service.
- Manual creation with missing required fields (e.g., blank title or non-positive page count) displays field-level errors while preserving entered values.

## Observable UI & Route Contract
- Routes: `/catalog` (with URL-synced search/sort/page query params) and `/books/:isbn13`.
- Accessible controls for searching, sorting, pagination, ISBN lookup, manual creation form, and (for librarians) editing and deleting with a confirmation dialog.
