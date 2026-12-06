import { subDays } from "date-fns";
import { CollectionPermission } from "@shared/types";
import { Revision } from "@server/models";
import {
  buildAdmin,
  buildCollection,
  buildDocument,
  buildTeam,
  buildUser,
} from "@server/test/factories";
import { getTestServer } from "@server/test/support";
import {
  backdateDocumentVerification,
  unwrapDocumentPayload,
} from "./helpers";

const server = getTestServer();

describe("Story 03 — Content-Edit Invalidation vs. Metadata Preservation", () => {
  it("clears verification when documents.update changes title or body text across replace, append, prepend, and patch modes", async () => {
    const user = await buildUser();
    const collection = await buildCollection({
      teamId: user.teamId,
      userId: user.id,
      permission: CollectionPermission.ReadWrite,
    });

    // 1. Title change clears verification
    const titleDoc = await buildDocument({
      teamId: user.teamId,
      userId: user.id,
      collectionId: collection.id,
      title: "Original Runbook Title",
      text: "Baseline procedure text.",
    });
    await server.post("/api/documents.verify", user, {
      body: { id: titleDoc.id, note: "Verified v1" },
    });

    const titleUpdateRes = await server.post("/api/documents.update", user, {
      body: {
        id: titleDoc.id,
        title: "Renamed Runbook Title",
      },
    });
    const titleUpdatePayload = unwrapDocumentPayload(
      await titleUpdateRes.json()
    );
    expect(titleUpdateRes.status).toBe(200);
    expect(titleUpdatePayload.verifiedAt).toBeNull();
    expect(titleUpdatePayload.verifiedBy).toBeNull();
    expect(titleUpdatePayload.verificationNote).toBeNull();
    expect(titleUpdatePayload.verificationStatus).toBe("unverified");

    // 2. Body text changes across all editModes ("replace", "append", "prepend", "patch") clear verification
    const modes: Array<{
      editMode: "replace" | "append" | "prepend" | "patch";
      findText?: string;
      text: string;
    }> = [
      { editMode: "replace", text: "Completely replaced instructions." },
      { editMode: "append", text: "\nAppended appendix section." },
      { editMode: "prepend", text: "Prepended notice.\n" },
      {
        editMode: "patch",
        findText: "Alpha step",
        text: "Beta step",
      },
    ];

    for (const mode of modes) {
      const doc = await buildDocument({
        teamId: user.teamId,
        userId: user.id,
        collectionId: collection.id,
        title: `Doc ${mode.editMode}`,
        text: "Header\n\nAlpha step\n\nFooter",
      });
      await server.post("/api/documents.verify", user, {
        body: { id: doc.id, note: `Verified before ${mode.editMode}` },
      });

      const updateRes = await server.post("/api/documents.update", user, {
        body: {
          id: doc.id,
          ...mode,
        },
      });
      const updated = unwrapDocumentPayload(await updateRes.json());
      expect(updateRes.status).toBe(200);
      expect(updated.verifiedAt).toBeNull();
      expect(updated.verifiedBy).toBeNull();
      expect(updated.verificationNote).toBeNull();
      expect(updated.verificationStatus).toBe("unverified");
      expect(updated.verificationExpiresAt).toBeNull();
    }
  });

  it("clears verification when editing a stale document so prior sign-offs do not carry over to new content", async () => {
    const admin = await buildAdmin();
    const collection = await buildCollection({
      teamId: admin.teamId,
      userId: admin.id,
    });
    await server.post("/api/collections.update", admin, {
      body: { id: collection.id, verificationCadenceDays: 5 },
    });

    const doc = await buildDocument({
      teamId: admin.teamId,
      userId: admin.id,
      collectionId: collection.id,
      text: "Old verified body",
    });
    await server.post("/api/documents.verify", admin, {
      body: { id: doc.id, note: "Old sign-off" },
    });
    await backdateDocumentVerification(doc.id, subDays(new Date(), 9));

    const editRes = await server.post("/api/documents.update", admin, {
      body: { id: doc.id, text: "Updated unverified body" },
    });
    const edited = unwrapDocumentPayload(await editRes.json());
    expect(editRes.status).toBe(200);
    expect(edited.verifiedAt).toBeNull();
    expect(edited.verifiedBy).toBeNull();
    expect(edited.verificationNote).toBeNull();
    expect(edited.verificationStatus).toBe("unverified");
  });

  it("clears verification when restoring an earlier revision whose content differs via documents.restore", async () => {
    const user = await buildUser();
    const collection = await buildCollection({
      teamId: user.teamId,
      userId: user.id,
      permission: CollectionPermission.ReadWrite,
    });

    const createRes = await server.post("/api/documents.create", user, {
      body: {
        collectionId: collection.id,
        title: "Deployment Guide",
        text: "Version 1 instructions",
        publish: true,
      },
    });
    const createdDoc = unwrapDocumentPayload(await createRes.json());
    expect(createRes.status).toBe(200);

    // Create initial revision snapshot and update to Version 2
    await Revision.createFromDocument(
      await (await import("@server/context")).createContext({ user }),
      await (
        await import("@server/models")
      ).Document.findByPk(createdDoc.id, { rejectOnEmpty: true })
    );

    const v1Revision = await Revision.findOne({
      where: { documentId: createdDoc.id },
      order: [["createdAt", "ASC"]],
    });
    expect(v1Revision).toBeTruthy();

    await server.post("/api/documents.update", user, {
      body: {
        id: createdDoc.id,
        text: "Version 2 instructions (verified)",
        done: true,
      },
    });

    const verifyRes = await server.post("/api/documents.verify", user, {
      body: { id: createdDoc.id, note: "Verified on v2" },
    });
    expect(verifyRes.status).toBe(200);

    // Restore back to v1Revision -> content reverted, so verification must clear!
    const restoreRes = await server.post("/api/documents.restore", user, {
      body: {
        id: createdDoc.id,
        revisionId: v1Revision!.id,
      },
    });
    const restoredPayload = unwrapDocumentPayload(await restoreRes.json());
    expect(restoreRes.status).toBe(200);
    expect(restoredPayload.verifiedAt).toBeNull();
    expect(restoredPayload.verifiedBy).toBeNull();
    expect(restoredPayload.verificationNote).toBeNull();
    expect(restoredPayload.verificationStatus).toBe("unverified");
  });

  it("preserves verification on no-op content updates, metadata-only updates, same-collection moves, stars, pins, and comments", async () => {
    const team = await buildTeam();
    const admin = await buildAdmin({ teamId: team.id });
    const commenter = await buildUser({ teamId: team.id });
    const collection = await buildCollection({
      teamId: team.id,
      userId: admin.id,
      permission: CollectionPermission.ReadWrite,
    });

    const parentDoc = await buildDocument({
      teamId: team.id,
      userId: admin.id,
      collectionId: collection.id,
      title: "Architecture Overview",
      text: "Stable body text",
    });
    const siblingDoc = await buildDocument({
      teamId: team.id,
      userId: admin.id,
      collectionId: collection.id,
      title: "Sibling Container",
      text: "Container text",
    });

    const verifyRes = await server.post("/api/documents.verify", admin, {
      body: { id: parentDoc.id, note: "Still valid" },
    });
    const originalVerifiedAt = unwrapDocumentPayload(
      await verifyRes.json()
    ).verifiedAt;
    expect(originalVerifiedAt).toBeTruthy();

    // 1. No-op title/text update preserves verification
    const noopRes = await server.post("/api/documents.update", admin, {
      body: {
        id: parentDoc.id,
        title: "  Architecture Overview  ",
      },
    });
    const noopPayload = unwrapDocumentPayload(await noopRes.json());
    expect(noopRes.status).toBe(200);
    expect(noopPayload.verificationStatus).toBe("verified");
    expect(noopPayload.verifiedBy?.id).toBe(admin.id);
    expect(noopPayload.verificationNote).toBe("Still valid");

    // 2. Metadata-only updates (icon, color, fullWidth, insightsEnabled) preserve verification
    const metaRes = await server.post("/api/documents.update", admin, {
      body: {
        id: parentDoc.id,
        icon: "📚",
        color: "#0366d6",
        fullWidth: true,
        insightsEnabled: true,
      },
    });
    const metaPayload = unwrapDocumentPayload(await metaRes.json());
    expect(metaRes.status).toBe(200);
    expect(metaPayload.verificationStatus).toBe("verified");
    expect(metaPayload.verifiedBy?.id).toBe(admin.id);
    expect(metaPayload.verificationNote).toBe("Still valid");

    // 3. Reordering / reparenting within the SAME collection preserves verification
    const moveSameColRes = await server.post("/api/documents.move", admin, {
      body: {
        id: parentDoc.id,
        collectionId: collection.id,
        parentDocumentId: siblingDoc.id,
        index: 0,
      },
    });
    expect(moveSameColRes.status).toBe(200);

    // 4. Starring, pinning, and commenting preserve verification
    const starRes = await server.post("/api/stars.create", commenter, {
      body: { documentId: parentDoc.id },
    });
    expect(starRes.status).toBe(200);

    const pinRes = await server.post("/api/pins.create", admin, {
      body: { documentId: parentDoc.id, collectionId: collection.id },
    });
    expect(pinRes.status).toBe(200);

    const commentRes = await server.post("/api/comments.create", commenter, {
      body: {
        documentId: parentDoc.id,
        data: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Looks great!" }],
            },
          ],
        },
      },
    });
    expect(commentRes.status).toBe(200);

    const finalInfoRes = await server.post("/api/documents.info", admin, {
      body: { id: parentDoc.id },
    });
    const finalPayload = unwrapDocumentPayload(await finalInfoRes.json());
    expect(finalPayload.verificationStatus).toBe("verified");
    expect(finalPayload.verifiedBy?.id).toBe(admin.id);
    expect(finalPayload.verificationNote).toBe("Still valid");
    expect(new Date(finalPayload.verifiedAt).toISOString()).toBe(
      new Date(originalVerifiedAt).toISOString()
    );
  });
});
