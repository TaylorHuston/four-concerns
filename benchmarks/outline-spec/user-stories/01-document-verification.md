# Story 01 — Document Verification (`documents.verify` & `documents.unverify`)

**Phase:** Initiative Foundation *(Model + Presenter + Policy + Lifecycle Cleanup)*  
**Builds on:** Pinned Outline baseline (`48db71c`) + [PRD.md](../PRD.md)

## Goal
Allow authorized team members to mark active, published, non-template documents as **verified** (with an optional note) or clear verification, expose verification state consistently across single and list document payloads without leaking internal metadata to public shares, and keep verification clean across document lifecycle operations.

## Required Behavior

- **Verifying a document (`POST /api/documents.verify`):**
  - Accepts `{ id: string, note?: string | null }` (`id` accepts document UUID or `urlId`, matching existing `documents.*` endpoints).
  - `note` is optional: when provided as a non-empty string, trim surrounding whitespace and enforce a maximum length of `280` characters (`400` validation error if exceeded); empty or whitespace-only strings normalize to `null`.
  - Records `verifiedAt` (current server timestamp), `verifiedBy` (the acting `User`), and `verificationNote` (`string | null`).
  - Re-verifying an already verified document updates `verifiedAt`, `verifiedBy`, and `verificationNote` to the new values (`note` omitted or `null` clears any prior note).
  - Emits an audit `Event` named `"documents.verify"` tied to `documentId`, `collectionId`, and actor context.
  - Returns `{ data, policies }` using Outline's standard document and policy presenters (`200`).
- **Unverifying a document (`POST /api/documents.unverify`):**
  - Accepts `{ id: string }`.
  - Clears `verifiedAt`, `verifiedBy` (`verifiedById`), and `verificationNote` back to `null`.
  - Calling `documents.unverify` on an already unverified active published document is idempotent (`200`, fields remain `null`; only emit `"documents.unverify"` when a verification was actually cleared or emit consistently—either is acceptable provided audit events are not fabricated on unauthorized calls).
  - Returns `{ data, policies }` (`200`).
- **Initial authorization (`verify` and `unverify` abilities on `Document`):**
  - Requires authentication (`401` if unauthenticated).
  - Requires that the document is **active, published, and not a template** (`!document.isDraft && document.isActive && !document.template`) and that the actor currently has update authority on the document (`can(actor, "update", document)`).
  - Guests and workspace viewers without qualifying document/collection write access are denied (`403`).
  - Serialized `policies` (`presentPolicies`) on `Document` include boolean `verify` and `unverify` abilities (`unverify` is `true` only when the actor is authorized *and* the document is currently verified, or matches `verify` on verified documents).
- **Document presentation & public-share redaction:**
  - **Authenticated payloads (`isPublic: false`):** `presentDocument` and `presentDocuments` include:
    - `verifiedAt`: ISO date/Date or `null`
    - `verifiedBy`: presented user object (`presentUser`) or `null` (including when the verifying user was later suspended/deactivated)
    - `verificationNote`: `string | null`
  - **Batch presentation (`presentDocuments`):** List endpoints (`documents.list`, `documents.viewed`, `documents.search`, etc.) must populate `verifiedBy` without introducing per-document N+1 user queries (follow the batch preloading pattern used for `deletedBy` in `presentDocuments`).
  - **Public shares (`isPublic: true`, e.g. `/api/shares.info`):** Must **not** expose `verifiedBy` or `verificationNote` (`undefined` / omitted from public payloads).
- **Lifecycle cleanup across existing commands/endpoints:**
  - **Duplicate (`documents.duplicate`):** Duplicated documents—including recursive child copies—must start **unverified** (`verifiedAt: null`, `verifiedBy: null`, `verificationNote: null`).
  - **Unpublish (`documents.unpublish`), Archive (`documents.archive`), Soft Delete (`documents.delete`):** Transitioning a verified document to draft, archived, or deleted clears its verification fields (`verifiedAt`, `verifiedById`, `verificationNote` reset to `null`).

## Edge Cases
- Attempting `documents.verify` on a draft, template, archived document, or trashed document fails (`400` or `403`) and leaves verification `null`.
- Verifying with `note: "   "` stores `verificationNote: null`.
- Verifying with a 281-character `note` fails with `400` validation error.
- User A verifies Document X, then User B lists documents in the collection via `documents.list`: `verifiedBy.id === userA.id` is present on the list item even when `verifiedBy` was not eager-loaded by default scope.

## Must Preserve
- Existing `documents.*` and `shares.*` behavior and payloads for unverified documents.
- Reversible Sequelize migration(s) in `server/migrations/` that run cleanly on `outline-test`.
