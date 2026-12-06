# MyLibrary — Starter Product Requirements Document (PRD)

**Status:** Draft (Tier 1 Benchmark Target)  
**Scope:** Shared starter PRD for incremental User Story delivery. Detailed feature behavior, acceptance criteria, and post-v1 evolution changes are supplied separately through sequenced User Stories.

---

## 1. Overview & Purpose

**MyLibrary** is a simplified, self-hosted personal book-tracking and community review web application (in the spirit of Goodreads and StoryGraph).

- **Readers** build and maintain their personal reading shelves, track reading progress through a structured reading lifecycle, rate and review books with StoryGraph-style quarter-star precision, and measure progress against an annual reading goal.
- **Librarians** maintain the shared canonical book catalog (including looking up book metadata from an external ISBN API) and moderate community reviews.

This PRD establishes shared product framing, domain vocabulary, user roles, non-negotiable invariants, and observable operational boundaries. It is intentionally **non-prescriptive about internal architecture**.

---

## 2. Users & Roles

| Role | Capabilities | Boundaries |
| --- | --- | --- |
| **Unauthenticated Visitor** | View the sign-in screen and check service health. | Cannot browse the catalog, view user libraries, or invoke protected mutations; redirected to sign-in in the UI and rejected by the server. |
| **Reader (`reader`)** | Browse/search the shared catalog; add books via ISBN lookup or manual fallback; manage their own shelves, reading status, progress, ratings, reviews, and annual reading goal; flag reviews. | May only create, edit, or delete their *own* shelf entries, reviews, and goals. Cannot edit canonical catalog metadata, delete catalog books, or moderate other users' reviews. |
| **Librarian (`librarian`)** | Everything a `reader` can do, plus curate canonical book metadata, delete unreferenced catalog books, and moderate community reviews. | Cannot hard-delete a book that is referenced by any reader's shelf/reading record. |

---

## 3. Domain Glossary

- **Book (Canonical Catalog Record):** A shared book entry in MyLibrary's catalog. Uniquely identified by a normalized **ISBN-13**, with title, author(s), page count, publication year, optional synopsis/description, and optional cover image URL.
- **Shelf Entry (Reading Record):** A reader's personal tracking record linking them to a Book, capturing reading status (`want-to-read`, `reading`, `finished`, `dnf`), progress, and relevant dates/notes.
- **Reading Status Lifecycle:** The explicit state of a reader's engagement with a Book:
  - `want-to-read` — queued for future reading
  - `reading` — currently in progress
  - `finished` — completed
  - `dnf` — Did Not Finish (abandoned with progress + brief reason)
- **Review & Rating:** A reader's optional numeric rating (`0.25` to `5.00` in `0.25` increments) and optional written review for a Book.
- **Reading Goal:** A reader's target count of finished books for a given calendar year.
- **ISBN Lookup Service:** An external, environment-configured HTTP service used to fetch canonical metadata when adding a book not already present in the local catalog.

---

## 4. High-Level Product Scope

MyLibrary is delivered incrementally across sequenced User Stories covering:

1. **Local Authentication & Application Shell:** Seeded `reader` and `librarian` accounts, session-based sign-in/sign-out, navigation shell, and health endpoint.
2. **Shared Book Catalog & ISBN Lookup:** Paginated browse/search/filter/sort catalog, cache-first ISBN lookup against the configured external ISBN service, graceful manual-entry fallback, and librarian metadata editing and protected deletion.
3. **Personal Shelves & Reading Lifecycle:** Adding books to personal shelves, transitioning across `want-to-read`, `reading`, `finished`, and `dnf` with guarded transitions and progress tracking.
4. **Quarter-Star Ratings & Reviews:** Reader-owned ratings and reviews on book detail views, plus accurate public rating averages.
5. **Annual Reading Goal & Personal Library Views:** Setting/updating a yearly target and filtering/sorting a reader's own library with URL-synced state.
6. **Post-v1 Evolution:** Subsequent User Stories will introduce realistic day-2+ enhancements and cross-cutting changes (e.g., reader tags/content warnings, re-reads, review flagging/moderation, and personal reading stats) on top of the working application.

---

## 5. Non-Negotiable Domain Invariants

These behavioral rules apply across the entire product and **must** be enforced on the server (never solely in client-side UI):

1. **Normalized ISBN Uniqueness:**
   - ISBN inputs strip spaces and hyphens and validate ISBN-10 or ISBN-13 checksums.
   - Valid ISBN-10 inputs normalize to their canonical ISBN-13 equivalent before lookup or storage.
   - No two canonical Books may share the same normalized ISBN-13.
2. **Cache-First ISBN Lookup with Graceful Fallback:**
   - Looking up an ISBN checks the local catalog first; if found, it returns/navigates to the existing Book without calling the external service.
   - Only local misses call the external ISBN lookup service.
   - If the external service returns `404` (not found), `5xx`, or times out, the application must never crash or block creation—it must present a manual book-creation form pre-filled with the normalized ISBN and a clear notice.
3. **Quarter-Star Rating Precision:**
   - All ratings must be multiples of `0.25` between `0.25` and `5.00` inclusive (e.g., `3.25`, `4.75`). Out-of-range or invalid increments (e.g., `3.3`, `0`, `5.5`) are rejected.
4. **Strict `DNF` Semantics:**
   - Marking a book `dnf` requires recording where the reader stopped (page number or percentage) and a brief reason.
   - `dnf` books **never** count toward a reader's annual reading goal.
   - `dnf` entries are **excluded** from a book's public average rating, even if the reader recorded a personal rating.
5. **Authorization & Row-Level Ownership:**
   - Unauthenticated requests to protected views or actions fail cleanly.
   - Readers cannot mutate another reader's shelf entries, reviews, or reading goals, and cannot invoke librarian-only actions.
6. **Protected Catalog Deletion:**
   - Librarians may delete a Book only if no reader currently references it on a shelf/reading record (and only after an explicit UI confirmation).
   - Deleting a referenced Book must be rejected with a clear conflict error.
   - Once deleted, accessing that Book returns a proper not-found (`404`) state.

---

## 6. Observable Boundaries & Operational Baseline

### 6.1 External ISBN API Adapter Contract
To keep automated verification deterministic and offline-safe while supporting real lookups in manual development, the application must read `ISBN_API_BASE_URL` from configuration and request:

- **Request:** `GET {ISBN_API_BASE_URL}/isbn/{isbn13}.json`
- **`200 OK` JSON response:**
  ```json
  {
    "isbn13": "9780140449136",
    "title": "The Odyssey",
    "authors": ["Homer"],
    "pageCount": 541,
    "publishYear": 1996,
    "description": "Optional synopsis text.",
    "coverUrl": "https://example.invalid/covers/9780140449136.jpg"
  }
  ```
- **`404 Not Found`:** Book metadata unavailable (trigger manual-entry fallback).
- **`5xx` / timeout / network error:** Upstream unavailable (trigger manual-entry fallback with non-blocking notice).

*(In manual development, a thin adapter or proxy can bridge this contract to Open Library or another public provider; in automated evaluation, `ISBN_API_BASE_URL` points to a local mock server.)*

### 6.2 UI & Accessibility Baseline
- **Semantic & Accessible Controls:** Pages use semantic HTML landmarks (`nav`, `main`, headings) and clear accessible labels/roles for inputs, buttons, dialogs, and status text.
- **Multi-Route Navigation & URL State:** Deep-linkable routes for primary views and book detail pages; list search, filters, sorting, and pagination sync with URL query parameters; dedicated 404 and unauthorized states.
- **Complete Interactive States:** Loading indicators, meaningful empty states, inline/field-level validation and server error display (preserving user input on failure), submit-in-flight locking, confirmation dialogs for destructive actions, and clear mutation feedback.
- **Responsive Layout:** Usable on both desktop and mobile viewports without broken controls.

### 6.3 Local Bootstrap & Testability Hooks
- **Zero-Ceremony Local Run:** Documented commands to install dependencies, run migrations, seed data, typecheck/lint, run tests, and boot the app locally with zero paid API keys.
- **Deterministic Reset & Seed:** A single documented command (or test-mode hook) that resets the local database to a known seeded state containing:
  - Seeded local accounts (for deterministic automated evaluation):
    - `reader1@mylibrary.local` / `password123` (role: `reader`)
    - `reader2@mylibrary.local` / `password123` (role: `reader`)
    - `librarian@mylibrary.local` / `password123` (role: `librarian`)
  - At least 12 initial canonical catalog books (for pagination testing), including at minimum these two pinned books:
    - `9780140449136` — *The Odyssey* by Homer (`541` pages, `1996`)
    - `9780441172719` — *Dune* by Frank Herbert (`688` pages, `1965`)
- **Health Endpoint:** A documented health check endpoint (e.g., `GET /health`) returning `200 OK` when the app and database are ready.

---

## 7. Explicit Non-Goals (Out of Scope)

The following are intentionally excluded from MyLibrary's Tier 1 scope:
- Public user signup, email verification, password reset flows, or third-party OAuth
- Following other users, friend activity feeds, or real-time messaging
- E-book file hosting, cover image file uploads, or async Goodreads CSV bulk import
- AI-generated summaries or recommendation engines
- Multi-tenancy, billing, or cloud deployment infrastructure

---

## 8. Intentionally Unconstrained (Left to Each Implementation)

Unless a specific evaluation run fixes the target stack externally, this PRD does **not** prescribe:
- Programming language, web framework, or UI library
- Database engine, schema layout, or ORM/query builder
- Client-server transport (REST JSON endpoints, RPC, framework server functions, etc.)
- Visual styling system or CSS framework
- Internal directory structure or module decomposition
