# Outline Initiative PRD — Knowledge Verification & Freshness Governance

## 1. Overview & Purpose

**Outline** is a collaborative team knowledge base organized around Collections and hierarchical Documents. Teams already archive or delete obsolete content (with an optional `deprecatedReason`), manage collection access approvals, and curate templates—but active documents still go silently out of date because readers cannot tell whether a published page has been recently reviewed or who stands behind its accuracy.

This initiative adds **Knowledge Verification & Freshness Governance** to Outline's server/API layer:

- Authorized team members can mark active published documents as **verified** (with an optional note) or clear verification.
- Collections can configure **who is allowed to verify** documents (`"read_write"` vs. `"admin"`), **how many days a verification stays fresh** before becoming `"stale"`, and whether **actively verified documents are frozen** against casual contributor edits/moves/deletion.
- Meaningful **content edits** (title/body changes or revision restores) automatically clear verification so edited content never impersonates a prior sign-off, while metadata-only updates and organization within the same collection preserve it.

This document establishes shared product framing, roles, domain vocabulary, cross-cutting invariants, and observable RPC API boundaries. Internal code structure, database schema details, and helper factoring remain up to the implementation within Outline's existing conventions.

---

## 2. Users, Roles & Existing Outline Permission Model

All rules integrate with Outline's existing workspace roles, collection permissions, direct document memberships, and personal collections:

| Role / Membership | Verification & Governance Capabilities | Boundaries |
| --- | --- | --- |
| **Unauthenticated / Public Share Visitor** | View publicly shared documents/collections via `/api/shares.info`. | Cannot call protected RPC endpoints. Public share payloads (`isPublic: true`) must **never** expose internal verifier user profiles (`verifiedBy`) or internal `verificationNote` text. |
| **Guest & Workspace Viewer** | Read documents they have access to, including verification status/timestamps on authenticated document payloads. | Cannot verify/unverify documents unless granted explicit qualifying permission, and cannot mutate collection governance settings. |
| **Document / Collection Contributor (`read_write`)** | Verify or unverify published active documents when the document's collection allows `"read_write"` verification (default). Edit documents unless frozen by `freezeVerifiedDocuments`. | Cannot verify/unverify in collections configured with `verificationPermission: "admin"`. Cannot edit, move, archive, or delete an actively `"verified"` document when `freezeVerifiedDocuments` is enabled on its collection. |
| **Collection Admin (`admin`), Direct Document Admin, & Workspace Admin** | Configure collection verification settings (for collections they can update), verify/unverify documents under `"admin"` verification policy, and edit or unverify frozen verified documents. | **Personal collection boundary:** Workspace admins do **not** gain automatic `verify`/`unverify` or collection-governance rights inside *another* user's personal collection (`ownerId != null`). |

---

## 3. Domain Glossary

- **Verification:** An explicit attestation on an active, published, non-template Document recording *when* it was verified (`verifiedAt`), *who* verified it (`verifiedBy`), and an optional short note (`verificationNote`).
- **Verification Status (`verificationStatus`):** The effective freshness state of a Document at read time:
  - `"unverified"` — never verified, or verification was cleared/invalidated.
  - `"verified"` — currently verified and either its collection has no cadence (`verificationCadenceDays === null`) or `verifiedAt + verificationCadenceDays` is still in the future.
  - `"stale"` — previously verified (`verifiedAt !== null`), and `verifiedAt + verificationCadenceDays` is at or in the past (`<= now`).
- **Verification Cadence (`verificationCadenceDays`):** Optional positive integer (`1`–`365`) on a Collection defining how many days a verification remains `"verified"` before transitioning to `"stale"`. `null` means verifications in that collection do not expire by time.
- **Verification Permission (`verificationPermission`):** Collection setting (`"read_write"` or `"admin"`, default `"read_write"`) controlling the minimum permission level required to verify or unverify documents in that collection.
- **Freeze Verified Documents (`freezeVerifiedDocuments`):** Collection boolean setting (default `false`). When `true`, documents whose effective `verificationStatus` is `"verified"` cannot be edited, moved, archived, unpublished, deleted, or unverified by standard `read_write` contributors—only collection/document admins (or non-personal workspace admins / personal collection owners) may modify or unverify them; once `"stale"` or `"unverified"`, normal contributor permissions resume.

---

## 4. Incremental Scope

This initiative is delivered across sequenced User Stories focused on Outline's backend (`server/` + `shared/`):

1. **Document Verification Core:** `documents.verify` and `documents.unverify` RPC endpoints, validation, `Event` audit logging, authenticated vs. public document presentation (including batch association loading without N+1 queries), and lifecycle cleanup on duplicate, unpublish, archive, and delete.
2. **Collection Verification Policy & Stale Cadence:** Collection-level `verificationPermission` and `verificationCadenceDays`, computed `verificationStatus` and `verificationExpiresAt` on presented documents, `documents.list` status filtering, personal-collection authorization boundaries, and cross-collection move behavior.
3. **Content-Edit Invalidation vs. Metadata Preservation:** Automatic verification reset when a document's title or body content changes (including all `documents.update` text edit modes and `documents.restore` revision restoration), while preserving verification across metadata-only updates, pins, stars, comments, and same-collection reordering.
4. **Freeze Verified Documents:** Collection-level `freezeVerifiedDocuments` enforcement across document update, move, archive, and delete policies/endpoints, automatic unfreezing when verification becomes `"stale"`, and full backward compatibility when disabled.

---

## 5. Non-Negotiable Domain Invariants

1. **Only Active, Published, Non-Template Documents Can Be Verified:**
   - Drafts (`publishedAt === null`), templates (`template === true`), archived documents (`archivedAt !== null`), and soft-deleted documents (`deletedAt !== null`) cannot be verified (`400` validation/invalid-request error or `403` policy denial as applicable) and must never carry an active verification.
   - Unpublishing, archiving, or deleting a verified document clears its verification fields.
   - Duplicating a verified document (`documents.duplicate`, including recursive child documents) always produces **unverified** copies.
2. **Public Share Privacy Boundary:**
   - When presenting a document or collection publicly (`isPublic: true`, such as `/api/shares.info`), internal governance metadata—specifically `verifiedBy`, `verificationNote`, `verificationPermission`, `verificationCadenceDays`, and `freezeVerifiedDocuments`—must **never** be exposed in the public payload.
3. **Staleness Is Time-Derived, Not Historical Data Loss:**
   - When a document ages past `verificationCadenceDays`, its effective `verificationStatus` becomes `"stale"`, while preserving the last `verifiedAt`, `verifiedBy`, and `verificationNote` so readers can still see *when* and *by whom* it was last verified.
4. **No Cross-Collection Privilege Escalation:**
   - Moving a verified document into another collection immediately evaluates `verificationStatus` and `verificationExpiresAt` against the destination collection's `verificationCadenceDays`.
   - If the user moving the document does **not** have `verify` permission in the destination collection (for example, moving from a `"read_write"` collection into an `"admin"`-gated verification collection as a non-admin), verification is cleared during the move.
5. **Content Changes Clear Verification; Non-Content Changes Do Not:**
   - Any mutation that actually changes a verified document's `title` or body content resets verification to unverified.
   - Updating presentation/metadata properties (`icon`, `color`, `fullWidth`, `preferences`, `insightsEnabled`), commenting, starring, pinning, or reordering/reparenting within the **same** collection preserves verification.
6. **Zero Regression on Existing Outline Behavior:**
   - Collections default to `verificationPermission: "read_write"`, `verificationCadenceDays: null`, and `freezeVerifiedDocuments: false`, preserving all existing Outline API behavior and test suites when the new settings are not active.

---

## 6. Observable API & Operational Baseline

### 6.1 RPC API Conventions
All new and extended endpoints follow Outline's existing Koa RPC conventions under `/api/<resource>.<action>`:
- `POST` requests with JSON bodies validated via Zod schemas (`schema.ts`).
- Standard responses shaped as `{ data, policies }` (single resource) or `{ data, pagination, policies }` (paginated list), with serialized CanCan abilities (`presentPolicies`) reflecting `verify` and `unverify` on `Document` models.
- Standard Outline error statuses: `401` unauthenticated, `403` unauthorized (`AuthorizationError`), `400` invalid input or invalid state (`ValidationError` / `InvalidRequestError`), `404` not found.

### 6.2 Local Verification Baseline
- **Runtime:** Node.js + Yarn (`npx --yes corepack yarn ...`), PostgreSQL (`outline-test`), and Redis (`127.0.0.1:6379`).
- **Database migrations:** Schema changes must include proper reversible Sequelize migrations under `server/migrations/` (`NODE_ENV=test npx --yes corepack yarn db:migrate`).
- **Tests & static checks:** Focused and full server Vitest suites (`npx --yes corepack yarn test:server <path>`) and linter (`npx --yes corepack yarn lint`).

---

## 7. Explicit Non-Goals

- Frontend React/MobX UI components, badges, or modals under `app/` (this benchmark slice is scoped to backend/API/domain behavior).
- Real-time Yjs collaborative websocket frame interception (`server/collaboration/`), unless shared commands are invoked.
- Scheduled background cron notifications or email digests when documents turn `"stale"`.
- External third-party integrations (Slack, GitHub, Linear, MCP tools).

---

## 8. Unconstrained Implementation Choices

Within Outline's existing TypeScript, Sequelize, CanCan policy, command, and presenter conventions, the implementation is free to choose:
- Exact database column/index layout or helper abstractions in `server/models/`, `server/commands/`, and `server/policies/`.
- Internal factoring of staleness SQL filtering vs. query scopes, provided pagination counts and returned rows on `documents.list` are exact.
- How batch user loading is structured inside `presentDocuments`, provided list endpoints avoid per-document N+1 user queries.
