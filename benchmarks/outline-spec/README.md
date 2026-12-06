# Outline Brownfield Specification (`outline-spec`)

A **Tier 2 brownfield benchmark specification** built on top of [Outline](https://github.com/outline/outline) (pinned baseline commit `48db71c`), evaluating how software development workflows and coding agents navigate, evolve, and preserve invariants inside a large production TypeScript/Koa/Sequelize/React monorepo.

## Initiative Focus: Knowledge Verification & Freshness Governance

Team wikis silently go out of date. Outline already supports archiving/deleting documents with a `deprecatedReason`, collection-level access approvals (`maintainerApprovalRequired`), and template governance (`templateManagement`), but has no concept of verifying that an active document is accurate, tracking when verified knowledge goes stale, invalidating verification when content changes, or freezing verified documents against casual edits.

This benchmark delivers that initiative incrementally across **4 API/domain User Stories**:

1. **[01 — Document Verification](user-stories/01-document-verification.md):** `documents.verify` & `documents.unverify`, presenter batch-loading (`verifiedBy`), public-share redaction, audit events, and lifecycle cleanup across duplicate/unpublish/archive/delete.
2. **[02 — Collection Verification Policy & Stale Cadence](user-stories/02-collection-verification-policy-and-cadence.md):** Collection-level `verificationPermission` (`"admin" | "read_write"`) and `verificationCadenceDays`, computed `verificationStatus` (`"unverified" | "verified" | "stale"`), `documents.list` filtering, personal-collection boundaries, and cross-collection move rules.
3. **[03 — Content-Edit Invalidation vs. Metadata Preservation](user-stories/03-content-edit-invalidation.md):** Cross-cutting invariant change ensuring title/body edits and revision restores clear verification while metadata updates, pins, comments, and same-collection reordering preserve it.
4. **[04 — Freeze Verified Documents](user-stories/04-freeze-verified-documents.md):** Collection-level `freezeVerifiedDocuments` protecting actively verified documents from `read_write` edits/moves/archival/deletion until either unverified by an authorized verifier or expired into `"stale"`.

## Current Maturity

- [x] Local runtime & Vitest `server` baseline verified (`48db71c`, Node 26 + Corepack Yarn 4.18 + Postgres/Redis)
- [x] Initiative PRD drafted ([PRD.md](PRD.md))
- [x] Sequenced brownfield User Stories drafted ([`user-stories/`](user-stories/), `01`–`04`)
- [x] Story-tagged external Vitest API acceptance suite ([`acceptance/`](acceptance/))

## Stamping Out an Isolated Run

Ensure Postgres (`127.0.0.1:5432`) and Redis (`127.0.0.1:6379`) are running (for example via Outline's `docker-compose.yml`), then initialize a standalone run repository from a local Outline checkout at `48db71c`:

```bash
node benchmarks/scripts/init-run.mjs \
  --app outline-spec \
  --from-repo /path/to/outline \
  --ref 48db71c \
  --run control-sol62 \
  --methodology "Plain agent (Control)"
```

## Directory Layout

- [PRD.md](PRD.md) — Shared Initiative PRD copied into each run repository
- `user-stories/` — Sequenced brownfield User Stories (`01`–`04`) fed one per session
- `implementations/` — Isolated, standalone Git repositories per run (gitignored by `four-concerns`; see [implementations/README.md](implementations/README.md))
- `acceptance/` — Story-tagged external Vitest API verification suite ([README](acceptance/README.md), [`run-acceptance.mjs`](acceptance/run-acceptance.mjs))
