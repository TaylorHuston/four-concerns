# Story 02 — Collection Verification Policy & Stale Cadence

**Phase:** Governance & Freshness Evolution *(Policy Tightening + Time-Derived Staleness + Move Rules)*  
**Builds on:** Story 01

## Goal
Let collections govern **who** can verify documents (`"read_write"` vs. `"admin"`) and **how long** verifications remain fresh (`verificationCadenceDays`), expose computed `verificationStatus` and `verificationExpiresAt` on documents, support filtering `documents.list` by `verificationStatus`, and prevent cross-collection moves from bypassing collection verification rules.

## Required Behavior

- **Collection governance settings (`collections.create`, `collections.update`, `presentCollection`):**
  - `verificationPermission`: `"read_write" | "admin"` (default `"read_write"`).
    - `"read_write"`: any user who can update the published document in that collection may `verify` / `unverify` it.
    - `"admin"`: only users with admin authority over the document/collection may `verify` / `unverify` it—specifically:
      - a collection `admin` (`CollectionPermission.Admin` via user or group membership, or `can(actor, "update", collection)`),
      - a direct document `admin` (`DocumentPermission.Admin` via user or group membership), or
      - a workspace `admin` (`actor.isAdmin`), **except** inside another user's personal collection (`collection.isPersonal`), where workspace admins do **not** gain automatic `verify` / `unverify` rights.
  - `verificationCadenceDays`: `integer | null` (default `null`).
    - When non-null, must be an integer between `1` and `365` inclusive (`400` validation error for `0`, negative numbers, decimals, or `> 365`).
    - Passing `null` disables time-based expiration for documents in that collection.
  - **Authenticated collection payloads (`isPublic: false`):** `presentCollection` includes `verificationPermission` and `verificationCadenceDays`.
  - **Public collection payloads (`isPublic: true`):** Must **not** expose `verificationPermission` or `verificationCadenceDays`.
- **Computed document freshness fields (`presentDocument` & `presentDocuments`, `isPublic: false` only):**
  - `verificationStatus`: `"unverified" | "verified" | "stale"`
    - `"unverified"` when `verifiedAt === null`.
    - `"verified"` when `verifiedAt !== null` and either the document's collection has `verificationCadenceDays === null` (or no collection) or `verifiedAt + verificationCadenceDays days > now`.
    - `"stale"` when `verifiedAt !== null` and the document's collection has `verificationCadenceDays !== null` and `verifiedAt + verificationCadenceDays days <= now`.
  - `verificationExpiresAt`: ISO date/Date equal to `verifiedAt + verificationCadenceDays days` when `verifiedAt !== null && verificationCadenceDays !== null`, otherwise `null`.
  - Becoming `"stale"` **preserves** `verifiedAt`, `verifiedBy`, and `verificationNote` so readers can still see the last verification record.
  - Public share payloads (`isPublic: true`) must **not** expose `verificationStatus` or `verificationExpiresAt`.
- **Filtering `POST /api/documents.list` by `verificationStatus`:**
  - Accepts optional `verificationStatus?: "unverified" | "verified" | "stale"` in the request body.
  - Returns only published documents readable by the caller whose current effective freshness matches `verificationStatus` (accounting for each document's collection `verificationCadenceDays`), with accurate `pagination` / total counts.
- **Cross-collection move semantics (`POST /api/documents.move`):**
  - Moving a verified document (and any moved verified child documents in its subtree) into a different collection:
    1. If the actor performing the move has `verify` authority on the document in the **destination** collection, verification (`verifiedAt`, `verifiedBy`, `verificationNote`) is preserved and its `verificationStatus` / `verificationExpiresAt` immediately reflect the destination collection's `verificationCadenceDays`.
    2. If the actor performing the move does **not** have `verify` authority in the destination collection (for example, a contributor with `read_write` in both collections moving a self-verified document into a destination collection with `verificationPermission: "admin"`), verification is **cleared** (`verifiedAt`, `verifiedById`, `verificationNote` set to `null`) on any moved documents the actor cannot verify in the destination.

## Edge Cases
- Document verified 10 days ago in Collection A (`verificationCadenceDays: null` → `"verified"`). Admin updates Collection A to `verificationCadenceDays: 7`: subsequent `documents.info` and `documents.list` immediately report `verificationStatus: "stale"` without mutating `verifiedAt`.
- Workspace admin attempts `documents.verify` on a document inside User B's personal collection where User B has not granted the admin access/admin membership: rejected (`403`).
- `documents.list` with `verificationStatus: "stale"` across multiple collections (when `collectionId` is omitted) accurately evaluates each collection's own `verificationCadenceDays`.

## Must Preserve
- All Story 01 behaviors (`documents.verify`, `documents.unverify`, `280`-char note validation, batch `verifiedBy` loading, public-share redaction, and duplicate/unpublish/archive/delete cleanup).
- Collection duplication (`collections.duplicate`) or standard `collections.*` endpoints continue working cleanly.
