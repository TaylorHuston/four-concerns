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

## Story-Tagged Playwright Suite *(planned)*

Black-box Playwright tests (`@story-01` through `@story-09`) will live here and drive any implementation externally via `APP_URL`, `MOCK_ISBN_URL`, and `RESET_CMD`.
