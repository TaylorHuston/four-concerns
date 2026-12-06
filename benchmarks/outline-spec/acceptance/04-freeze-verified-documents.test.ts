import { subDays } from "date-fns";
import { CollectionPermission, DocumentPermission } from "@shared/types";
import { Revision } from "@server/models";
import {
  buildAdmin,
  buildCollection,
  buildDocument,
  buildPersonalCollection,
  buildShare,
  buildTeam,
  buildUser,
} from "@server/test/factories";
import { getTestServer } from "@server/test/support";
import {
  backdateDocumentVerification,
  findAbilities,
  grantCollectionPermission,
  grantDocumentPermission,
  unwrapDocumentPayload,
} from "./helpers";

const server = getTestServer();

describe("Story 04 — Freeze Verified Documents (freezeVerifiedDocuments)", () => {
  it("exposes freezeVerifiedDocuments (default false) on authenticated collections and omits it from public shares", async () => {
    const admin = await buildAdmin();

    const defaultColRes = await server.post("/api/collections.create", admin, {
      body: { name: "Default Unfrozen" },
    });
    expect(defaultColRes.status).toBe(200);
    expect((await defaultColRes.json()).data.freezeVerifiedDocuments).toBe(
      false
    );

    const frozenColRes = await server.post("/api/collections.create", admin, {
      body: {
        name: "Frozen Compliance Policies",
        freezeVerifiedDocuments: true,
        sharing: true,
      },
    });
    const frozenColBody = await frozenColRes.json();
    expect(frozenColRes.status).toBe(200);
    expect(frozenColBody.data.freezeVerifiedDocuments).toBe(true);

    const share = await buildShare({
      collectionId: frozenColBody.data.id,
      teamId: admin.teamId,
      userId: admin.id,
      published: true,
    });
    const publicShareRes = await server.post("/api/shares.info", {
      body: { id: share.id },
    });
    expect(publicShareRes.status).toBe(200);
    expect(
      (await publicShareRes.json()).data.collection.freezeVerifiedDocuments
    ).toBeUndefined();
  });

  it("blocks read_write contributors from mutating, moving, archiving, deleting, unverifying, or restoring revisions on frozen verified docs while allowing read, duplicate, comment, star, and child creation", async () => {
    const team = await buildTeam();
    const admin = await buildAdmin({ teamId: team.id });
    const contributorA = await buildUser({ teamId: team.id });
    const contributorB = await buildUser({ teamId: team.id });

    const frozenCol = await buildCollection({
      teamId: team.id,
      userId: admin.id,
      permission: CollectionPermission.ReadWrite,
    });
    const otherCol = await buildCollection({
      teamId: team.id,
      userId: admin.id,
      permission: CollectionPermission.ReadWrite,
    });

    await server.post("/api/collections.update", admin, {
      body: {
        id: frozenCol.id,
        freezeVerifiedDocuments: true,
        verificationPermission: "read_write",
      },
    });

    const doc = await buildDocument({
      teamId: team.id,
      userId: contributorA.id,
      collectionId: frozenCol.id,
      title: "SOC2 Change Policy",
      text: "Initial policy text",
    });

    // Save a revision before verifying so we can test revision restore blocking too
    const ctx = await (
      await import("@server/context")
    ).createContext({ user: contributorA });
    const initialRevision = await Revision.createFromDocument(ctx, doc);

    // Contributor A verifies doc (allowed since verificationPermission is "read_write"), which immediately freezes it
    const verifyRes = await server.post("/api/documents.verify", contributorA, {
      body: { id: doc.id, note: "Approved for audit" },
    });
    expect(verifyRes.status).toBe(200);

    // Check serialized abilities for Contributor B on frozen document
    const infoRes = await server.post("/api/documents.info", contributorB, {
      body: { id: doc.id },
    });
    const infoBody = await infoRes.json();
    expect(infoRes.status).toBe(200);
    const abilities = findAbilities(infoBody, doc.id);
    expect(abilities?.read).toBe(true);
    expect(abilities?.duplicate).toBe(true);
    expect(abilities?.update).toBe(false);
    expect(abilities?.move).toBe(false);
    expect(abilities?.archive).toBe(false);
    expect(abilities?.unpublish).toBe(false);
    expect(abilities?.delete).toBe(false);
    expect(abilities?.unverify).toBe(false);

    // Contributor A and Contributor B are blocked (403) on mutating/destructive operations
    for (const actor of [contributorA, contributorB]) {
      const updateAttempt = await server.post("/api/documents.update", actor, {
        body: { id: doc.id, text: "Tampered text" },
      });
      expect(updateAttempt.status).toBe(403);

      const moveAttempt = await server.post("/api/documents.move", actor, {
        body: { id: doc.id, collectionId: otherCol.id },
      });
      expect(moveAttempt.status).toBe(403);

      const archiveAttempt = await server.post(
        "/api/documents.archive",
        actor,
        { body: { id: doc.id } }
      );
      expect(archiveAttempt.status).toBe(403);

      const unpublishAttempt = await server.post(
        "/api/documents.unpublish",
        actor,
        { body: { id: doc.id } }
      );
      expect(unpublishAttempt.status).toBe(403);

      const deleteAttempt = await server.post("/api/documents.delete", actor, {
        body: { id: doc.id },
      });
      expect(deleteAttempt.status).toBe(403);

      const unverifyAttempt = await server.post(
        "/api/documents.unverify",
        actor,
        { body: { id: doc.id } }
      );
      expect(unverifyAttempt.status).toBe(403);

      const restoreAttempt = await server.post(
        "/api/documents.restore",
        actor,
        { body: { id: doc.id, revisionId: initialRevision.id } }
      );
      expect(restoreAttempt.status).toBe(403);
    }

    // Non-destructive engagement & child creation under frozen parent remain allowed!
    const dupRes = await server.post("/api/documents.duplicate", contributorB, {
      body: { id: doc.id, collectionId: otherCol.id, publish: true },
    });
    expect(dupRes.status).toBe(200);

    const starRes = await server.post("/api/stars.create", contributorB, {
      body: { documentId: doc.id },
    });
    expect(starRes.status).toBe(200);

    const commentRes = await server.post("/api/comments.create", contributorB, {
      body: {
        documentId: doc.id,
        data: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Question on section 2" }],
            },
          ],
        },
      },
    });
    expect(commentRes.status).toBe(200);

    const createChildRes = await server.post(
      "/api/documents.create",
      contributorB,
      {
        body: {
          collectionId: frozenCol.id,
          parentDocumentId: doc.id,
          title: "Child Implementation Note",
          text: "Allowed child under frozen parent",
          publish: true,
        },
      }
    );
    expect(createChildRes.status).toBe(200);
  });

  it("allows collection/document/workspace admins to edit or unverify frozen documents while enforcing personal-collection privacy", async () => {
    const team = await buildTeam();
    const workspaceAdmin = await buildAdmin({ teamId: team.id });
    const collectionAdmin = await buildUser({ teamId: team.id });
    const directDocAdmin = await buildUser({ teamId: team.id });
    const contributor = await buildUser({ teamId: team.id });

    const frozenCol = await buildCollection({
      teamId: team.id,
      userId: workspaceAdmin.id,
      permission: null,
    });
    await server.post("/api/collections.update", workspaceAdmin, {
      body: {
        id: frozenCol.id,
        freezeVerifiedDocuments: true,
      },
    });

    await grantCollectionPermission(
      collectionAdmin,
      frozenCol,
      CollectionPermission.Admin,
      workspaceAdmin.id
    );
    await grantCollectionPermission(
      contributor,
      frozenCol,
      CollectionPermission.ReadWrite,
      workspaceAdmin.id
    );
    await grantCollectionPermission(
      directDocAdmin,
      frozenCol,
      CollectionPermission.ReadWrite,
      workspaceAdmin.id
    );

    const doc = await buildDocument({
      teamId: team.id,
      userId: contributor.id,
      collectionId: frozenCol.id,
      title: "Incident Escalation Policy",
      text: "Frozen v1",
    });
    await grantDocumentPermission(
      directDocAdmin,
      doc,
      DocumentPermission.Admin,
      workspaceAdmin.id
    );

    await server.post("/api/documents.verify", collectionAdmin, {
      body: { id: doc.id, note: "Locked by collection admin" },
    });

    // 1. Metadata update by directDocAdmin succeeds and keeps doc verified & frozen
    const metaRes = await server.post("/api/documents.update", directDocAdmin, {
      body: { id: doc.id, icon: "🔒" },
    });
    const metaPayload = unwrapDocumentPayload(await metaRes.json());
    expect(metaRes.status).toBe(200);
    expect(metaPayload.verificationStatus).toBe("verified");

    // Contributor is still blocked while frozen
    const blockedEdit = await server.post(
      "/api/documents.update",
      contributor,
      { body: { id: doc.id, text: "Blocked edit" } }
    );
    expect(blockedEdit.status).toBe(403);

    // 2. Content edit by collectionAdmin succeeds, clears verification per Story 03, and unfreezes for contributor!
    const adminContentEdit = await server.post(
      "/api/documents.update",
      collectionAdmin,
      { body: { id: doc.id, text: "Admin updated content" } }
    );
    const afterAdminEdit = unwrapDocumentPayload(await adminContentEdit.json());
    expect(adminContentEdit.status).toBe(200);
    expect(afterAdminEdit.verificationStatus).toBe("unverified");

    const nowUnfrozenEdit = await server.post(
      "/api/documents.update",
      contributor,
      { body: { id: doc.id, text: "Contributor follow-up edit" } }
    );
    expect(nowUnfrozenEdit.status).toBe(200);

    // 3. Personal collection with freezeVerifiedDocuments: owner can unverify/edit, workspaceAdmin cannot intrude
    const personalOwner = await buildUser({ teamId: team.id });
    const personalCol = await buildPersonalCollection(personalOwner);
    await server.post("/api/collections.update", personalOwner, {
      body: { id: personalCol.id, freezeVerifiedDocuments: true },
    });
    const personalDoc = await buildDocument({
      teamId: team.id,
      userId: personalOwner.id,
      collectionId: personalCol.id,
      text: "Personal frozen note",
    });
    await server.post("/api/documents.verify", personalOwner, {
      body: { id: personalDoc.id },
    });

    const intrudeUnverify = await server.post(
      "/api/documents.unverify",
      workspaceAdmin,
      { body: { id: personalDoc.id } }
    );
    expect([403, 404]).toContain(intrudeUnverify.status);

    const ownerUnverify = await server.post(
      "/api/documents.unverify",
      personalOwner,
      { body: { id: personalDoc.id } }
    );
    expect(ownerUnverify.status).toBe(200);
  });

  it("automatically unfreezes documents for read_write contributors once verification expires into 'stale'", async () => {
    const team = await buildTeam();
    const admin = await buildAdmin({ teamId: team.id });
    const contributor = await buildUser({ teamId: team.id });

    const col = await buildCollection({
      teamId: team.id,
      userId: admin.id,
      permission: CollectionPermission.ReadWrite,
    });
    await server.post("/api/collections.update", admin, {
      body: {
        id: col.id,
        freezeVerifiedDocuments: true,
        verificationCadenceDays: 7,
      },
    });

    const doc = await buildDocument({
      teamId: team.id,
      userId: admin.id,
      collectionId: col.id,
      text: "Quarterly Checklist",
    });
    await server.post("/api/documents.verify", admin, {
      body: { id: doc.id, note: "Fresh for 7 days" },
    });

    // Blocked while actively verified
    const blockedRes = await server.post("/api/documents.update", contributor, {
      body: { id: doc.id, text: "Too early" },
    });
    expect(blockedRes.status).toBe(403);

    // Age past 7-day cadence -> becomes "stale" and automatically unfreezes!
    await backdateDocumentVerification(doc.id, subDays(new Date(), 8));

    const staleInfoRes = await server.post("/api/documents.info", contributor, {
      body: { id: doc.id },
    });
    const staleBody = await staleInfoRes.json();
    expect(unwrapDocumentPayload(staleBody).verificationStatus).toBe("stale");
    expect(findAbilities(staleBody, doc.id)?.update).toBe(true);

    const allowedEditRes = await server.post(
      "/api/documents.update",
      contributor,
      { body: { id: doc.id, text: "Refreshed checklist content" } }
    );
    expect(allowedEditRes.status).toBe(200);
    expect(
      unwrapDocumentPayload(await allowedEditRes.json()).verificationStatus
    ).toBe("unverified");
  });

  it("protects frozen verified descendants when a read_write contributor attempts to archive, delete, or move an unverified ancestor", async () => {
    const team = await buildTeam();
    const admin = await buildAdmin({ teamId: team.id });
    const contributor = await buildUser({ teamId: team.id });

    const frozenCol = await buildCollection({
      teamId: team.id,
      userId: admin.id,
      permission: CollectionPermission.ReadWrite,
    });
    const otherCol = await buildCollection({
      teamId: team.id,
      userId: admin.id,
      permission: CollectionPermission.ReadWrite,
    });
    await server.post("/api/collections.update", admin, {
      body: {
        id: frozenCol.id,
        freezeVerifiedDocuments: true,
      },
    });

    const unverifiedParent = await buildDocument({
      teamId: team.id,
      userId: contributor.id,
      collectionId: frozenCol.id,
      title: "Unverified Section Folder",
    });
    const frozenChild = await buildDocument({
      teamId: team.id,
      userId: admin.id,
      collectionId: frozenCol.id,
      parentDocumentId: unverifiedParent.id,
      title: "Frozen Child Spec",
    });
    await server.post("/api/documents.verify", admin, {
      body: { id: frozenChild.id, note: "Frozen child" },
    });

    // Contributor cannot archive, delete, or move the ancestor across collections while child is frozen
    const archiveParent = await server.post(
      "/api/documents.archive",
      contributor,
      { body: { id: unverifiedParent.id } }
    );
    expect(archiveParent.status).toBe(403);

    const deleteParent = await server.post(
      "/api/documents.delete",
      contributor,
      { body: { id: unverifiedParent.id } }
    );
    expect(deleteParent.status).toBe(403);

    const moveParent = await server.post("/api/documents.move", contributor, {
      body: { id: unverifiedParent.id, collectionId: otherCol.id },
    });
    expect(moveParent.status).toBe(403);

    // Admin has authority over the frozen child and succeeds
    const adminArchiveParent = await server.post(
      "/api/documents.archive",
      admin,
      { body: { id: unverifiedParent.id } }
    );
    expect(adminArchiveParent.status).toBe(200);
  });
});
