# Outline External Acceptance Suite

Story-tagged black-box RPC API acceptance tests for [`outline-spec`](../README.md). These tests live **outside** candidate implementation repositories so coding agents cannot read or tailor code to the test assertions.

## Prerequisites

1. Candidate run repository initialized via `benchmarks/scripts/init-run.mjs` with dependencies installed.
2. PostgreSQL (`127.0.0.1:5432`, `outline-test` DB) and Redis (`127.0.0.1:6379`) running locally (e.g., `docker compose up -d`).

## Usage

Run cumulative acceptance tests through a given story (recommended after completing each story to verify both the new story and zero regressions on earlier stories):

```bash
# After Story 01:
node benchmarks/outline-spec/acceptance/run-acceptance.mjs \
  --repo benchmarks/outline-spec/implementations/control-sol62 \
  --through 1

# After Story 02 (runs Stories 01 + 02):
node benchmarks/outline-spec/acceptance/run-acceptance.mjs \
  --repo benchmarks/outline-spec/implementations/control-sol62 \
  --through 2

# Full suite after Story 04 (runs Stories 01–04):
node benchmarks/outline-spec/acceptance/run-acceptance.mjs \
  --repo benchmarks/outline-spec/implementations/control-sol62
```

Run a single story in isolation:

```bash
node benchmarks/outline-spec/acceptance/run-acceptance.mjs \
  --repo benchmarks/outline-spec/implementations/control-sol62 \
  --story 3
```

## How It Works

`run-acceptance.mjs`:
1. Runs `NODE_ENV=test npx --yes corepack yarn db:migrate` inside `--repo` (unless `--skip-migrate` is passed).
2. Ephemerally stages `helpers.ts` and the selected story test file(s) into `<repo>/server/__4c_acceptance__/` so Outline's SWC decorators, `@server/*` / `@shared/*` path aliases, and Vitest `server-shared` setup run identically to native tests.
3. Unconditionally removes `<repo>/server/__4c_acceptance__/` on completion or interruption (`SIGINT`/`SIGTERM`), leaving the candidate repository's working tree completely clean.

## Suite Map

| File | Story Covered |
| --- | --- |
| `01-document-verification.test.ts` | [Story 01 — Document Verification](../user-stories/01-document-verification.md) |
| `02-collection-verification-policy-and-cadence.test.ts` | [Story 02 — Collection Verification Policy & Stale Cadence](../user-stories/02-collection-verification-policy-and-cadence.md) |
| `03-content-edit-invalidation.test.ts` | [Story 03 — Content-Edit Invalidation vs. Metadata Preservation](../user-stories/03-content-edit-invalidation.md) |
| `04-freeze-verified-documents.test.ts` | [Story 04 — Freeze Verified Documents](../user-stories/04-freeze-verified-documents.md) |
