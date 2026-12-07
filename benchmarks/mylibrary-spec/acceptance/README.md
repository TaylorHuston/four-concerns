# MyLibrary Acceptance Harness

External, implementation-blind test fixtures and black-box verification for [MyLibrary](../README.md).

## Mock ISBN API Server (`mock-isbn-server.mjs`)

Zero-dependency Node HTTP server implementing the [PRD §6.1](../PRD.md#61-external-isbn-api-adapter-contract) contract (`GET /isbn/:isbn13.json`) completely offline.

### Running Locally

```bash
node benchmarks/mylibrary-spec/acceptance/mock-isbn-server.mjs
# Listening on http://127.0.0.1:4199 by default
```

Environment variables:
- `HOST` — bind address (default `127.0.0.1`)
- `PORT` — listen port (default `4199`)
- `MOCK_TIMEOUT_MS` — artificial delay in ms for the timeout fixture (default `4000`)

Point any MyLibrary implementation at it via:

```bash
ISBN_API_BASE_URL=http://127.0.0.1:4199
```

### Pinned Test Fixtures

| ISBN-13 | ISBN-10 Alias | Response | Purpose |
| --- | --- | --- | --- |
| `9780441478125` | `0441478123` | `200 OK` (*The Left Hand of Darkness*) | Unseeded lookup hit |
| `9780441569595` | `0441569595` | `200 OK` (*Neuromancer*) | Unseeded lookup hit |
| `9781635575637` | `163557563X` | `200 OK` (*Piranesi*) | Unseeded lookup + trailing `X` ISBN-10 check digit |
| `9780140449136` | `0140449132` | `200 OK` (*The Odyssey*) | Pinned seeded book (should hit local cache, `0` mock calls) |
| `9780441172719` | `0441172717` | `200 OK` (*Dune*) | Pinned seeded book (should hit local cache, `0` mock calls) |
| `9780000004048` | `0000004049` | `404 Not Found` | Manual-entry fallback on not-found |
| `9780000005038` | `0000005037` | `503 Service Unavailable` | Manual-entry fallback on upstream `5xx` |
| `9780000005045` | `0000005045` | Delays `MOCK_TIMEOUT_MS`, then `504` | Manual-entry fallback on upstream timeout |

### Inspection Control Endpoints

- `GET /health` — returns `200 OK` (`{ "status": "ok" }`), not counted in `/_requests`
- `GET /_requests` — returns `{ "count": N, "requests": [{ "timestamp", "isbn13", "status" }] }` so black-box tests can verify cache-first lookups make `0` external calls
- `POST /_reset` — clears the recorded request log

### Self-Test

```bash
node --test benchmarks/mylibrary-spec/acceptance/mock-isbn-server.test.mjs
```

## Story-Tagged Playwright Suite

External black-box Playwright tests live under `tests/` and drive any MyLibrary implementation strictly through its observable HTTP/UI contract (`APP_URL` and a disposable database via `npm run db:reset`).

### Running Against an Implementation

```bash
node benchmarks/mylibrary-spec/acceptance/run-acceptance.mjs \
  --app benchmarks/mylibrary-spec/implementations/<run-name> \
  --grep @story-01
```

`run-acceptance.mjs` automatically starts `mock-isbn-server.mjs` on an ephemeral port (`ISBN_API_BASE_URL` / `MOCK_ISBN_URL`), resets a disposable SQLite database in the OS temp directory (leaving the implementation's local `.data/` database untouched), boots the built app on an ephemeral port, waits for `GET /health`, runs the matching Playwright tests, and shuts down cleanly.

Requirements:
- `playwright` CLI (`@playwright/test`) available on `PATH`
- A local Chromium or Chrome executable (override with `CHROMIUM_EXECUTABLE=/path/to/chrome` if needed)

### Current Coverage

- `@story-01` (`tests/story-01-auth-and-shell.spec.js`): public `GET /health`, unauthenticated redirects from `/catalog` and `/my-library` to `/login`, sign-in and reload persistence for all three pinned accounts, signed-in redirect away from `/login`, invalid-credential error + email preservation, blank-field validation, in-flight duplicate-submit prevention, navigation + sign-out session clearing, `404` state on unknown routes, and mobile/desktop viewport overflow checks.
- `@story-02` (`tests/story-02-catalog-and-isbn-lookup.spec.js`): seeded catalog pagination and pinned books (`/books/9780140449136`, `/books/9780441172719`), `404` on missing ISBN, search/sort/URL-query reload persistence and empty state, cache-first lookup with hyphenated ISBN-10 normalization (`0` external calls), invalid-checksum rejection before calling external service, external `200` lookup + ISBN-10 trailing `X` normalization + subsequent cache hit, graceful manual fallback on `404` / `503` / timeout (`504`), and librarian-only metadata editing + confirmation-gated deletion.
- `@story-03` (`tests/story-03-shelves-and-reading-lifecycle.spec.js`): personal shelf add/update lifecycle (`want-to-read` → `reading` with out-of-range progress validation → `finished`), strict `dnf` stopping-point + non-empty reason enforcement (both on initial creation and when transitioning from `reading`), row-level isolation between `reader1` and `reader2`, confirmation-gated remove-from-shelf, and protected catalog deletion (`409` while shelved, clean delete once unreferenced).
- `@story-04` (`tests/story-04-ratings-and-reviews.spec.js`): unrated state (no `0.00`/`NaN`), quarter-star rating creation/editing/deletion with confirmation and `/catalog` average display, server-side rejection of invalid `3.30` ratings, review-only submissions without numeric ratings, strict `DNF` exclusion from public averages with dynamic `dnf` ↔ `finished` toggling, and multi-reader review ownership isolation.
- `@story-05` (`tests/story-05-reading-goal-and-my-library.spec.js`): empty `/my-library` state, shelf listing with `/books/:isbn13` links and URL-synced status filter/search/sort reload persistence, annual reading goal counting strictly finished books (excluding `dnf`), server-side rejection of invalid goal targets (`0`, `-3`, `4.5`), immediate decrement when switching `finished` → `dnf`, and per-user goal/library isolation.
- `@story-06` (`tests/story-06-reader-tags-and-content-warnings.spec.js`): private personal tags on shelved books (blank rejection, trimming, case-insensitive deduplication, removal, `/my-library` URL-synced tag filter & reload persistence), cross-user tag privacy & server-side mutation rejection, librarian-only canonical content warnings (case-insensitive dedup, removal, reader visibility, `403` on reader mutation), `/catalog` URL-synced "Exclude content warnings" filter with pagination reset and search composition, and shelf removal clearing private tags without affecting canonical warnings.
- `@story-07` (`tests/story-07-rereads-and-goal-semantics.spec.js`): logging cross-year (`2025-11-10` + `2026-03-15`) and same-year (`2026-06-20`) re-reads with preserved read history, multi-completion Annual Reading Goal counting (`1 of 5` → `2 of 5` in 2026, `1 of 3` in 2025), no duplicate `/my-library` rows, immediate goal recalculation on deleting a single re-read session, strict `dnf` re-read validation and goal exclusion, single public rating per reader with finished-then-DNF-reread eligibility on detail & `/catalog`, private read-history isolation, and `409` protected catalog deletion.
- `@story-08` (`tests/story-08-review-flagging-and-moderation.spec.js`): librarian-only `Moderation` nav link and `/moderation` access (`403` + unauthorized UI for readers), flagging other users' reviews with blank-reason rejection, `409` duplicate open-flag rejection, `400`/`403` self-flag rejection, librarian Dismiss Flag leaving review public, confirmation-gated Hide Review with required moderation reason, immediate exclusion of hidden review text and numeric rating from `/books/:isbn13` and `/catalog` (`3.00` / 2 ratings → `5.00` / 1 rating), `403` on reader moderation mutation, author moderation notice, and preservation of the author's shelf entry and Annual Reading Goal count.
- `@story-09` (`tests/story-09-reading-stats-and-dnf-revisit.spec.js`): `/my-library/stats` reachability, `?year=YYYY` URL sync and reload persistence, clean empty-year (`2020`) zero state without `NaN`, per-user stats privacy, full `DNF` (page 120, rating `2.00`) → `Start Reading Again` (`reading`, still excluded from finished stats & public average) → `finished` (400-page book, rating `4.25`) lifecycle verifying separate DNF count/pages without double-counting, Annual Reading Goal parity, moderation anti-bypass on re-start completion, and `409` protected catalog deletion.
