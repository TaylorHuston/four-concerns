# Story 03 — Content-Edit Invalidation vs. Metadata Preservation

**Phase:** Cross-Cutting Invariant Change *(Multi-Entry-Point Mutation Discrimination)*  
**Builds on:** Stories 01–02

## Goal
Ensure that any change to a verified document's **title or body content** automatically resets its verification to `"unverified"`, while **metadata/display updates, engagement actions, and same-collection reordering** keep existing verification intact.

## Required Behavior

- **Content mutations that MUST clear verification (`verifiedAt`, `verifiedById`, `verificationNote` → `null`):**
  1. **`POST /api/documents.update` when `title` changes:** Updating `title` to a different trimmed string than the current `document.title` clears verification.
  2. **`POST /api/documents.update` when body content changes:** Updating `text` (across all supported `editMode` values: `"replace"`, `"append"`, `"prepend"`, and `"patch"`) or `data` such that the resulting document content differs from before the update clears verification.
  3. **`POST /api/documents.restore` with `revisionId`:** Restoring a verified document to a revision whose title or content differs from the current document clears verification.
  - When verification is cleared automatically due to a content edit or revision restore, `verificationStatus` becomes `"unverified"` and `verificationExpiresAt` becomes `null` on the returned payload.
  - Note: Applies equally whether the document was `"verified"` or `"stale"` prior to the content edit—once edited, prior verification metadata is cleared so stale sign-offs from an older revision are not shown as the sign-off for new text.
- **No-op content updates preserve verification:**
  - Calling `documents.update` with the **exact same** `title` (after trim) and/or identical `text` (no effective change to title or body) must **preserve** existing verification.
- **Non-content / metadata / organizational operations that MUST preserve verification:**
  - Updating `icon`, `color`, `fullWidth`, `preferences`, `insightsEnabled`, or `templateId` via `documents.update` (without changing `title` or body content).
  - Reordering or reparenting a verified document (and its child documents) **within the same collection** via `documents.move`.
  - Pinning/unpinning (`pins.*`), starring/unstarring (`stars.*`), viewing (`views.*`), subscribing (`subscriptions.*`), and creating/updating/resolving/deleting comments or reactions (`comments.*`, `reactions.*`) on the document.

## Edge Cases
- Verified document has text `"Hello world"`. Editor calls `documents.update` with `{ id, icon: "🚀", fullWidth: true }`: document stays `"verified"` with original `verifiedAt`, `verifiedBy`, and `verificationNote`.
- Verified document has text `"Hello world"`. Editor calls `documents.update` with `{ id, text: "\nMore details", editMode: "append" }`: content changed, so returned payload has `verifiedAt: null`, `verifiedBy: null`, `verificationNote: null`, `verificationStatus: "unverified"`.
- Verified document is edited, creating a new revision, then re-verified, and later restored to the earlier revision via `documents.restore` (`{ id, revisionId }`): verification is cleared because content reverted away from the verified revision.

## Must Preserve
- Stories 01–02 collection policies (`verificationPermission`, `verificationCadenceDays`), cross-collection move rules (moving across collections still preserves or clears verification per Story 02, never treating a cross-collection move by an authorized verifier as a content edit!), public-share redaction, and `documents.list` filtering.
