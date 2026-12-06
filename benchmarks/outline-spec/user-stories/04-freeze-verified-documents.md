# Story 04 — Freeze Verified Documents (`freezeVerifiedDocuments`)

**Phase:** Policy & Lifecycle Evolution *(Conditional Write-Lock Interacting with Staleness & Invalidation)*  
**Builds on:** Stories 01–03

## Goal
Allow collections to protect **actively verified** documents from casual edits, moves, archival, and deletion by regular contributors (`freezeVerifiedDocuments: true`), while allowing authorized verifiers to update or unverify them and automatically lifting the freeze once a verification expires into `"stale"`.

## Required Behavior

- **Collection setting (`collections.create`, `collections.update`, `presentCollection`):**
  - `freezeVerifiedDocuments`: `boolean` (default `false`).
  - Included on authenticated `presentCollection` payloads (`isPublic: false`); omitted/unexposed on public share payloads (`isPublic: true`).
- **When a document is considered frozen:**
  - A document is **frozen** if and only if **all** of the following hold:
    1. Its collection has `freezeVerifiedDocuments === true`, **and**
    2. Its current effective `verificationStatus` is `"verified"` (i.e., `verifiedAt !== null` and **not** `"stale"`).
- **Authorization rules while a document is frozen:**
  - When `freezeVerifiedDocuments === true` and `verificationStatus === "verified"`, **only actors with admin-level authority** over the document—collection `admin`, direct document `admin`, collection `owner` (for personal collections), or workspace `admin` (for non-personal collections)—may `update`, `move`, `archive`, `unpublish`, `delete`, or `unverify` the frozen document (or `restore` a prior revision onto it).
  - Standard `read_write` contributors (even if the collection's `verificationPermission` is `"read_write"`) are **denied (`403` `AuthorizationError`)** on `documents.update`, `documents.move`, `documents.archive`, `documents.unpublish`, `documents.delete`, `documents.restore` (revision restore), and `documents.unverify` while the document is frozen.
  - Read and non-destructive engagement abilities (`read`, `download`, `duplicate`, `comment`, `star`, `subscribe`) remain **allowed** according to normal Outline policies.
  - **Serialized `policies` (`presentPolicies`):**
    - For a non-admin `read_write` contributor viewing a frozen verified document, serialized `abilities` on that `Document` must accurately report `false` for `update`, `move`, `archive`, `unpublish`, `delete`, and `unverify`.
- **Admin edit & unverify behavior on frozen documents:**
  - An authorized admin (collection `admin`, direct document `admin`, personal collection `owner`, or non-personal workspace `admin`) **can**:
    1. Call `documents.unverify` to unfreeze the document for contributors, **or**
    2. Directly edit the document via `documents.update` / `documents.restore`: if that edit changes title or body content, Story 03's content-edit invalidation clears verification (which also unfreezes the document); if it only updates metadata (e.g., `icon`), the update succeeds and the document stays verified and frozen.
- **Automatic unfreeze on `"stale"`:**
  - As soon as `verifiedAt + verificationCadenceDays` is in the past (`verificationStatus === "stale"`), the document is **no longer frozen**: standard `read_write` contributors immediately regain their normal `update`, `move`, `archive`, `unpublish`, and `delete` abilities without needing an admin to manually unverify first.
- **Subtree / parent interactions on `documents.move` and `documents.archive` / `documents.delete`:**
  - A `read_write` contributor **may still create child documents** (`documents.create` with `parentDocumentId`) under a frozen verified parent document if they otherwise have collection write access, because adding a child does not alter the parent's verified content.
  - However, moving, archiving, or deleting an ancestor document whose **descendant subtree** contains a frozen verified document that the actor is not authorized to modify/archive/delete must be rejected (`403`) rather than silently mutating or archiving the frozen child!

## Edge Cases
- Collection has `freezeVerifiedDocuments: true`, `verificationPermission: "read_write"`, `verificationCadenceDays: 7`. Contributor A (`read_write`) verifies Document X: Document X is now frozen, so Contributor A (and Contributor B, also `read_write`) immediately cannot edit, unverify, or delete Document X (`403`)—only a collection/document/workspace admin can modify or unverify it, **until** 7 days pass and Document X turns `"stale"`, at which point Contributor A & B can edit it again.
- Collection has `freezeVerifiedDocuments: false` (default): `read_write` contributors can freely edit, move, unverify, archive, and delete verified documents as in Stories 01–03.
- Parent Document P is unverified, Child Document C is actively verified in a collection with `freezeVerifiedDocuments: true`: a `read_write` contributor attempting `documents.archive` or `documents.delete` on P is rejected (`403`) because C in its subtree is frozen; a collection `admin` succeeds.

## Must Preserve
- Stories 01–03 verification endpoints, cadence/staleness calculation, `documents.list` filtering, cross-collection move verification checks, content-edit invalidation vs. metadata preservation, and public-share redaction.
- All existing Outline document/collection behaviors and tests when `freezeVerifiedDocuments` is `false`.
