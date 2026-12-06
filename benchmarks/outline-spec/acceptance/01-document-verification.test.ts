import { addDays, subDays } from "date-fns";
import { vi } from "vitest";
import { CollectionPermission } from "@shared/types";
import { Document, Event } from "@server/models";
import { sequelize } from "@server/storage/database";
import {
  buildAdmin,
  buildCollection,
  buildDocument,
  buildDraftDocument,
  buildGuestUser,
  buildShare,
  buildTeam,
  buildUser,
  buildViewer,
} from "@server/test/factories";
import { getTestServer } from "@server/test/support";
import {
  findAbilities,
  grantCollectionPermission,
  unwrapDocumentPayload,
} from "./helpers";

const server = getTestServer();

describe("Story 01 — Document Verification (documents.verify & documents.unverify)", () => {
  it("requires authentication on documents.verify and documents.unverify", async () => {
    const user = await buildUser();
    const doc = await buildDocument({
      userId: user.id,
      teamId: user.teamId,
    });

    const verifyRes = await server.post("/api/documents.verify", {
      body: { id: doc.id },
    });
    expect(verifyRes.status).toBe(401);

    const unverifyRes = await server.post("/api/documents.unverify", {
      body: { id: doc.id },
    });
    expect(unverifyRes.status).toBe(401);
  });

  it("verifies an active published document by UUID or urlId, trims note, emits Event, and exposes policies", async () => {
    const team = await buildTeam();
    const author = await buildUser({ teamId: team.id });
    const verifier = await buildUser({ teamId: team.id });
    const collection = await buildCollection({
      teamId: team.id,
      userId: author.id,
      permission: CollectionPermission.ReadWrite,
    });
    const doc = await buildDocument({
      teamId: team.id,
      userId: author.id,
      collectionId: collection.id,
    });

    const res = await server.post("/api/documents.verify", verifier, {
      body: {
        id: doc.urlId,
        note: "  Reviewed against Q4 runbook  ",
      },
    });
    const body = await res.json();
    expect(res.status).toBe(200);

    const payload = unwrapDocumentPayload(body);
    expect(payload.id).toBe(doc.id);
    expect(payload.verifiedAt).toBeTruthy();
    expect(new Date(payload.verifiedAt).getTime()).toBeGreaterThan(
      subDays(new Date(), 1).getTime()
    );
    expect(new Date(payload.verifiedAt).getTime()).toBeLessThan(
      addDays(new Date(), 1).getTime()
    );
    expect(payload.verifiedBy?.id).toBe(verifier.id);
    expect(payload.verificationNote).toBe("Reviewed against Q4 runbook");

    const abilities = findAbilities(body, doc.id);
    expect(abilities?.verify).toBe(true);
    expect(abilities?.unverify).toBe(true);

    const auditEvent = await Event.findOne({
      where: {
        name: "documents.verify",
        documentId: doc.id,
        actorId: verifier.id,
      },
    });
    expect(auditEvent).toBeTruthy();
  });

  it("normalizes whitespace-only notes to null, rejects notes > 280 chars with 400, and updates on re-verify", async () => {
    const user = await buildUser();
    const secondVerifier = await buildUser({ teamId: user.teamId });
    const collection = await buildCollection({
      teamId: user.teamId,
      userId: user.id,
      permission: CollectionPermission.ReadWrite,
    });
    const doc = await buildDocument({
      teamId: user.teamId,
      userId: user.id,
      collectionId: collection.id,
    });

    const tooLongRes = await server.post("/api/documents.verify", user, {
      body: {
        id: doc.id,
        note: "x".repeat(281),
      },
    });
    expect(tooLongRes.status).toBe(400);

    const whitespaceRes = await server.post("/api/documents.verify", user, {
      body: {
        id: doc.id,
        note: "   \n\t  ",
      },
    });
    const whitespaceBody = await whitespaceRes.json();
    expect(whitespaceRes.status).toBe(200);
    expect(unwrapDocumentPayload(whitespaceBody).verificationNote).toBeNull();

    const withNoteRes = await server.post("/api/documents.verify", user, {
      body: {
        id: doc.id,
        note: "Initial note",
      },
    });
    expect(withNoteRes.status).toBe(200);
    expect(
      unwrapDocumentPayload(await withNoteRes.json()).verificationNote
    ).toBe("Initial note");

    const reverifyRes = await server.post(
      "/api/documents.verify",
      secondVerifier,
      {
        body: { id: doc.id },
      }
    );
    const reverifyPayload = unwrapDocumentPayload(await reverifyRes.json());
    expect(reverifyRes.status).toBe(200);
    expect(reverifyPayload.verifiedBy?.id).toBe(secondVerifier.id);
    expect(reverifyPayload.verificationNote).toBeNull();
  });

  it("unverifies a verified document and stays idempotent on already unverified documents", async () => {
    const user = await buildUser();
    const collection = await buildCollection({
      teamId: user.teamId,
      userId: user.id,
      permission: CollectionPermission.ReadWrite,
    });
    const doc = await buildDocument({
      teamId: user.teamId,
      userId: user.id,
      collectionId: collection.id,
    });

    await server.post("/api/documents.verify", user, {
      body: { id: doc.id, note: "Verified" },
    });

    const unverifyRes = await server.post("/api/documents.unverify", user, {
      body: { id: doc.id },
    });
    const unverifyPayload = unwrapDocumentPayload(await unverifyRes.json());
    expect(unverifyRes.status).toBe(200);
    expect(unverifyPayload.verifiedAt).toBeNull();
    expect(unverifyPayload.verifiedBy).toBeNull();
    expect(unverifyPayload.verificationNote).toBeNull();

    const secondUnverify = await server.post("/api/documents.unverify", user, {
      body: { id: doc.id },
    });
    expect(secondUnverify.status).toBe(200);
    const secondPayload = unwrapDocumentPayload(await secondUnverify.json());
    expect(secondPayload.verifiedAt).toBeNull();
  });

  it("denies viewers, guests, and read-only members from verifying or unverifying (403)", async () => {
    const team = await buildTeam();
    const admin = await buildAdmin({ teamId: team.id });
    const viewer = await buildViewer({ teamId: team.id });
    const guest = await buildGuestUser({ teamId: team.id });
    const readOnlyMember = await buildUser({ teamId: team.id });

    const privateCollection = await buildCollection({
      teamId: team.id,
      userId: admin.id,
      permission: null,
    });
    await grantCollectionPermission(
      readOnlyMember,
      privateCollection,
      CollectionPermission.Read,
      admin.id
    );
    await grantCollectionPermission(
      viewer,
      privateCollection,
      CollectionPermission.Read,
      admin.id
    );
    await grantCollectionPermission(
      guest,
      privateCollection,
      CollectionPermission.Read,
      admin.id
    );

    const doc = await buildDocument({
      teamId: team.id,
      userId: admin.id,
      collectionId: privateCollection.id,
    });

    for (const actor of [viewer, guest, readOnlyMember]) {
      const verifyAttempt = await server.post("/api/documents.verify", actor, {
        body: { id: doc.id },
      });
      expect(verifyAttempt.status).toBe(403);
    }

    const okVerify = await server.post("/api/documents.verify", admin, {
      body: { id: doc.id, note: "Admin sign-off" },
    });
    expect(okVerify.status).toBe(200);

    for (const actor of [viewer, guest, readOnlyMember]) {
      const unverifyAttempt = await server.post(
        "/api/documents.unverify",
        actor,
        { body: { id: doc.id } }
      );
      expect(unverifyAttempt.status).toBe(403);
    }
  });

  it("rejects verifying drafts, templates, archived documents, and soft-deleted documents", async () => {
    const admin = await buildAdmin();
    const collection = await buildCollection({
      teamId: admin.teamId,
      userId: admin.id,
      permission: CollectionPermission.ReadWrite,
    });

    const activeDoc = await buildDocument({
      teamId: admin.teamId,
      userId: admin.id,
      collectionId: collection.id,
    });
    const validRes = await server.post("/api/documents.verify", admin, {
      body: { id: activeDoc.id },
    });
    expect(validRes.status).toBe(200);

    const draft = await buildDraftDocument({
      teamId: admin.teamId,
      userId: admin.id,
      collectionId: collection.id,
    });
    const template = await buildDocument({
      teamId: admin.teamId,
      userId: admin.id,
      collectionId: collection.id,
      template: true,
    });
    const archived = await buildDocument({
      teamId: admin.teamId,
      userId: admin.id,
      collectionId: collection.id,
      archivedAt: new Date(),
    });
    const deleted = await buildDocument({
      teamId: admin.teamId,
      userId: admin.id,
      collectionId: collection.id,
    });
    await deleted.destroy();

    for (const candidate of [draft, template, archived]) {
      const res = await server.post("/api/documents.verify", admin, {
        body: { id: candidate.id },
      });
      expect([400, 403]).toContain(res.status);
    }

    const deletedRes = await server.post("/api/documents.verify", admin, {
      body: { id: deleted.id },
    });
    expect([400, 403, 404]).toContain(deletedRes.status);
  });

  it("batch-loads verifiedBy in presentDocuments (documents.list) without N+1 user queries", async () => {
    const team = await buildTeam();
    const author = await buildUser({ teamId: team.id });
    const reader = await buildUser({ teamId: team.id });
    const collection = await buildCollection({
      teamId: team.id,
      userId: author.id,
      permission: CollectionPermission.ReadWrite,
    });

    const expectedVerifierByDocId = new Map<string, string>();
    for (let i = 0; i < 8; i += 1) {
      const verifier = await buildUser({ teamId: team.id });
      const doc = await buildDocument({
        teamId: team.id,
        userId: author.id,
        collectionId: collection.id,
        title: `Verified Doc ${i}`,
      });
      const vRes = await server.post("/api/documents.verify", verifier, {
        body: { id: doc.id, note: `Note ${i}` },
      });
      expect(vRes.status).toBe(200);
      expectedVerifierByDocId.set(doc.id, verifier.id);
    }

    let userSelectCount = 0;
    const querySpy = vi.spyOn(sequelize, "query").mockImplementation(
      // @ts-expect-error forwarding variadic sequelize.query arguments
      function (this: typeof sequelize, sql: unknown, ...rest: unknown[]) {
        const sqlText =
          typeof sql === "string"
            ? sql
            : typeof (sql as { query?: string })?.query === "string"
              ? (sql as { query: string }).query
              : "";
        if (/SELECT[\s\S]*FROM\s+"users"/i.test(sqlText)) {
          userSelectCount += 1;
        }
        return (
          Object.getPrototypeOf(sequelize).query as (
            ...args: unknown[]
          ) => unknown
        ).call(this, sql, ...rest);
      }
    );

    try {
      const listRes = await server.post("/api/documents.list", reader, {
        body: { collectionId: collection.id, limit: 25 },
      });
      const listBody = await listRes.json();
      expect(listRes.status).toBe(200);
      expect(listBody.data).toHaveLength(8);

      for (const item of listBody.data) {
        expect(item.verifiedBy?.id).toBe(expectedVerifierByDocId.get(item.id));
      }

      // Auth lookup + batch preload of verifiers should be <= 4 queries, never >= 8
      expect(userSelectCount).toBeLessThanOrEqual(4);
    } finally {
      querySpy.mockRestore();
    }
  });

  it("redacts verifiedBy and verificationNote on public shares (shares.info & documents.info)", async () => {
    const user = await buildUser();
    const collection = await buildCollection({
      teamId: user.teamId,
      userId: user.id,
      sharing: true,
    });
    const doc = await buildDocument({
      teamId: user.teamId,
      userId: user.id,
      collectionId: collection.id,
    });

    const verifyRes = await server.post("/api/documents.verify", user, {
      body: {
        id: doc.id,
        note: "Internal audit note — never expose publicly",
      },
    });
    expect(verifyRes.status).toBe(200);

    const share = await buildShare({
      documentId: doc.id,
      teamId: user.teamId,
      userId: user.id,
      published: true,
    });

    const shareInfoRes = await server.post("/api/shares.info", {
      body: { id: share.id },
    });
    const shareInfoBody = await shareInfoRes.json();
    expect(shareInfoRes.status).toBe(200);
    expect(shareInfoBody.data.document.verifiedBy).toBeUndefined();
    expect(shareInfoBody.data.document.verificationNote).toBeUndefined();

    const publicDocInfoRes = await server.post("/api/documents.info", {
      body: { shareId: share.id },
    });
    const publicDocPayload = unwrapDocumentPayload(
      await publicDocInfoRes.json()
    );
    expect(publicDocInfoRes.status).toBe(200);
    expect(publicDocPayload.verifiedBy).toBeUndefined();
    expect(publicDocPayload.verificationNote).toBeUndefined();
  });

  it("produces unverified copies on duplicate (including recursive children) and clears verification on unpublish, archive, and delete", async () => {
    const user = await buildUser();
    const collection = await buildCollection({
      teamId: user.teamId,
      userId: user.id,
      permission: CollectionPermission.ReadWrite,
    });

    const parent = await buildDocument({
      teamId: user.teamId,
      userId: user.id,
      collectionId: collection.id,
      title: "Verified Parent",
    });
    const child = await buildDocument({
      teamId: user.teamId,
      userId: user.id,
      collectionId: collection.id,
      parentDocumentId: parent.id,
      title: "Verified Child",
    });

    await server.post("/api/documents.verify", user, {
      body: { id: parent.id, note: "Parent verified" },
    });
    await server.post("/api/documents.verify", user, {
      body: { id: child.id, note: "Child verified" },
    });

    // 1. Duplicate recursively: copies must be unverified, originals stay verified
    const dupRes = await server.post("/api/documents.duplicate", user, {
      body: {
        id: parent.id,
        collectionId: collection.id,
        publish: true,
        recursive: true,
      },
    });
    const dupBody = await dupRes.json();
    expect(dupRes.status).toBe(200);
    expect(dupBody.data.documents.length).toBeGreaterThanOrEqual(2);
    for (const copy of dupBody.data.documents) {
      expect(copy.verifiedAt).toBeNull();
      expect(copy.verifiedBy).toBeNull();
      expect(copy.verificationNote).toBeNull();
    }

    const origParentInfo = await server.post("/api/documents.info", user, {
      body: { id: parent.id },
    });
    expect(
      unwrapDocumentPayload(await origParentInfo.json()).verifiedAt
    ).toBeTruthy();

    // 2. Unpublish clears verification
    const docToUnpublish = await buildDocument({
      teamId: user.teamId,
      userId: user.id,
      collectionId: collection.id,
    });
    await server.post("/api/documents.verify", user, {
      body: { id: docToUnpublish.id, note: "Will unpublish" },
    });
    const unpubRes = await server.post("/api/documents.unpublish", user, {
      body: { id: docToUnpublish.id },
    });
    expect(unpubRes.status).toBe(200);
    const unpubPayload = unwrapDocumentPayload(await unpubRes.json());
    expect(unpubPayload.verifiedAt).toBeNull();
    expect(unpubPayload.verifiedBy).toBeNull();
    expect(unpubPayload.verificationNote).toBeNull();

    // 3. Archive clears verification
    const docToArchive = await buildDocument({
      teamId: user.teamId,
      userId: user.id,
      collectionId: collection.id,
    });
    await server.post("/api/documents.verify", user, {
      body: { id: docToArchive.id, note: "Will archive" },
    });
    const archiveRes = await server.post("/api/documents.archive", user, {
      body: { id: docToArchive.id },
    });
    expect(archiveRes.status).toBe(200);
    const archivePayload = unwrapDocumentPayload(await archiveRes.json());
    expect(archivePayload.verifiedAt).toBeNull();
    expect(archivePayload.verifiedBy).toBeNull();
    expect(archivePayload.verificationNote).toBeNull();

    // 4. Soft delete clears verification
    const docToDelete = await buildDocument({
      teamId: user.teamId,
      userId: user.id,
      collectionId: collection.id,
    });
    await server.post("/api/documents.verify", user, {
      body: { id: docToDelete.id, note: "Will delete" },
    });
    const delRes = await server.post("/api/documents.delete", user, {
      body: { id: docToDelete.id, permanent: false },
    });
    expect(delRes.status).toBe(200);

    const deletedRecord = await Document.unscoped().findByPk(docToDelete.id, {
      paranoid: false,
    });
    if (deletedRecord && "verifiedAt" in deletedRecord) {
      expect(
        (deletedRecord as unknown as { verifiedAt: Date | null }).verifiedAt
      ).toBeNull();
    }
    const deletedListRes = await server.post("/api/documents.deleted", user);
    const deletedListBody = await deletedListRes.json();
    const deletedItem = deletedListBody.data.find(
      (d: { id: string }) => d.id === docToDelete.id
    );
    expect(deletedItem?.verifiedAt ?? null).toBeNull();
  });
});
