import { addDays, subDays } from "date-fns";
import { CollectionPermission, DocumentPermission } from "@shared/types";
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

describe("Story 02 — Collection Verification Policy & Stale Cadence", () => {
  it("supports verificationPermission and verificationCadenceDays on collections, validates bounds, and redacts from public shares", async () => {
    const admin = await buildAdmin();

    const createRes = await server.post("/api/collections.create", admin, {
      body: {
        name: "Engineering Standards",
        verificationPermission: "admin",
        verificationCadenceDays: 30,
      },
    });
    const createBody = await createRes.json();
    expect(createRes.status).toBe(200);
    expect(createBody.data.verificationPermission).toBe("admin");
    expect(createBody.data.verificationCadenceDays).toBe(30);

    const collectionId = createBody.data.id;

    for (const invalidCadence of [0, -7, 366, 14.5]) {
      const badRes = await server.post("/api/collections.update", admin, {
        body: {
          id: collectionId,
          verificationCadenceDays: invalidCadence,
        },
      });
      expect(badRes.status).toBe(400);
    }

    const resetRes = await server.post("/api/collections.update", admin, {
      body: {
        id: collectionId,
        verificationCadenceDays: null,
        verificationPermission: "read_write",
        sharing: true,
      },
    });
    const resetBody = await resetRes.json();
    expect(resetRes.status).toBe(200);
    expect(resetBody.data.verificationCadenceDays).toBeNull();
    expect(resetBody.data.verificationPermission).toBe("read_write");

    const share = await buildShare({
      collectionId,
      teamId: admin.teamId,
      userId: admin.id,
      published: true,
    });
    const publicShareRes = await server.post("/api/shares.info", {
      body: { id: share.id },
    });
    const publicShareBody = await publicShareRes.json();
    expect(publicShareRes.status).toBe(200);
    expect(
      publicShareBody.data.collection.verificationPermission
    ).toBeUndefined();
    expect(
      publicShareBody.data.collection.verificationCadenceDays
    ).toBeUndefined();
  });

  it("enforces verificationPermission: 'admin' while respecting personal-collection privacy boundaries", async () => {
    const team = await buildTeam();
    const workspaceAdmin = await buildAdmin({ teamId: team.id });
    const collectionAdmin = await buildUser({ teamId: team.id });
    const docAdmin = await buildUser({ teamId: team.id });
    const contributor = await buildUser({ teamId: team.id });

    const createColRes = await server.post(
      "/api/collections.create",
      workspaceAdmin,
      {
        body: {
          name: "Guarded Runbooks",
          permission: null,
          verificationPermission: "admin",
        },
      }
    );
    expect(createColRes.status).toBe(200);
    const guardedColId = (await createColRes.json()).data.id;
    const guardedCollection = await buildCollection({
      teamId: team.id,
      userId: workspaceAdmin.id,
      permission: null,
    });
    await server.post("/api/collections.update", workspaceAdmin, {
      body: {
        id: guardedCollection.id,
        verificationPermission: "admin",
      },
    });
    void guardedColId;

    await grantCollectionPermission(
      collectionAdmin,
      guardedCollection,
      CollectionPermission.Admin,
      workspaceAdmin.id
    );
    await grantCollectionPermission(
      contributor,
      guardedCollection,
      CollectionPermission.ReadWrite,
      workspaceAdmin.id
    );
    await grantCollectionPermission(
      docAdmin,
      guardedCollection,
      CollectionPermission.ReadWrite,
      workspaceAdmin.id
    );

    const doc = await buildDocument({
      teamId: team.id,
      userId: contributor.id,
      collectionId: guardedCollection.id,
    });
    await grantDocumentPermission(
      docAdmin,
      doc,
      DocumentPermission.Admin,
      workspaceAdmin.id
    );

    // Contributor with ReadWrite cannot verify under "admin" policy
    const contribInfo = await server.post("/api/documents.info", contributor, {
      body: { id: doc.id },
    });
    expect(findAbilities(await contribInfo.json(), doc.id)?.verify).toBe(false);

    const contribVerify = await server.post(
      "/api/documents.verify",
      contributor,
      { body: { id: doc.id } }
    );
    expect(contribVerify.status).toBe(403);

    // Collection Admin, Document Admin, and Workspace Admin all succeed
    for (const allowedActor of [collectionAdmin, docAdmin, workspaceAdmin]) {
      const okVerify = await server.post(
        "/api/documents.verify",
        allowedActor,
        { body: { id: doc.id, note: `By ${allowedActor.id}` } }
      );
      expect(okVerify.status).toBe(200);
    }

    // Contributor also cannot unverify under "admin" policy
    const contribUnverify = await server.post(
      "/api/documents.unverify",
      contributor,
      { body: { id: doc.id } }
    );
    expect(contribUnverify.status).toBe(403);

    // Personal collection boundary: workspaceAdmin cannot verify inside another user's personal collection
    const personalOwner = await buildUser({ teamId: team.id });
    const personalCol = await buildPersonalCollection(personalOwner);
    const personalDoc = await buildDocument({
      teamId: team.id,
      userId: personalOwner.id,
      collectionId: personalCol.id,
    });

    const ownerVerify = await server.post(
      "/api/documents.verify",
      personalOwner,
      { body: { id: personalDoc.id, note: "My personal note" } }
    );
    expect(ownerVerify.status).toBe(200);

    const intrudingAdminVerify = await server.post(
      "/api/documents.verify",
      workspaceAdmin,
      { body: { id: personalDoc.id } }
    );
    expect([403, 404]).toContain(intrudingAdminVerify.status);
  });

  it("computes verificationStatus ('unverified' | 'verified' | 'stale') and verificationExpiresAt, preserving history when stale", async () => {
    const admin = await buildAdmin();
    const collection = await buildCollection({
      teamId: admin.teamId,
      userId: admin.id,
      sharing: true,
    });
    const doc = await buildDocument({
      teamId: admin.teamId,
      userId: admin.id,
      collectionId: collection.id,
    });

    // 1. Unverified initially
    const initialInfo = await server.post("/api/documents.info", admin, {
      body: { id: doc.id },
    });
    const initialPayload = unwrapDocumentPayload(await initialInfo.json());
    expect(initialPayload.verificationStatus).toBe("unverified");
    expect(initialPayload.verificationExpiresAt).toBeNull();

    // 2. Verified with no cadence -> "verified", expiresAt: null
    const verifyRes = await server.post("/api/documents.verify", admin, {
      body: { id: doc.id, note: "Still accurate" },
    });
    const verifiedPayload = unwrapDocumentPayload(await verifyRes.json());
    expect(verifiedPayload.verificationStatus).toBe("verified");
    expect(verifiedPayload.verificationExpiresAt).toBeNull();

    // 3. Configure 7-day cadence -> "verified", expiresAt ~ +7 days
    await server.post("/api/collections.update", admin, {
      body: { id: collection.id, verificationCadenceDays: 7 },
    });
    const freshInfo = await server.post("/api/documents.info", admin, {
      body: { id: doc.id },
    });
    const freshPayload = unwrapDocumentPayload(await freshInfo.json());
    expect(freshPayload.verificationStatus).toBe("verified");
    expect(freshPayload.verificationExpiresAt).toBeTruthy();
    const expectedExpiry = addDays(new Date(freshPayload.verifiedAt), 7);
    expect(
      Math.abs(
        new Date(freshPayload.verificationExpiresAt).getTime() -
          expectedExpiry.getTime()
      )
    ).toBeLessThan(5_000);

    // 4. Backdate verifiedAt to 10 days ago -> "stale", while preserving verifiedAt, verifiedBy, verificationNote
    const tenDaysAgo = subDays(new Date(), 10);
    await backdateDocumentVerification(doc.id, tenDaysAgo);

    const staleInfo = await server.post("/api/documents.info", admin, {
      body: { id: doc.id },
    });
    const stalePayload = unwrapDocumentPayload(await staleInfo.json());
    expect(stalePayload.verificationStatus).toBe("stale");
    expect(stalePayload.verifiedBy?.id).toBe(admin.id);
    expect(stalePayload.verificationNote).toBe("Still accurate");
    expect(
      Math.abs(
        new Date(stalePayload.verifiedAt).getTime() - tenDaysAgo.getTime()
      )
    ).toBeLessThan(2_000);

    // 5. Public share omits verificationStatus and verificationExpiresAt
    const share = await buildShare({
      documentId: doc.id,
      teamId: admin.teamId,
      userId: admin.id,
      published: true,
    });
    const shareRes = await server.post("/api/shares.info", {
      body: { id: share.id },
    });
    const shareDoc = (await shareRes.json()).data.document;
    expect(shareDoc.verificationStatus).toBeUndefined();
    expect(shareDoc.verificationExpiresAt).toBeUndefined();
  });

  it("filters documents.list accurately by verificationStatus across collections with different cadences", async () => {
    const team = await buildTeam();
    const admin = await buildAdmin({ teamId: team.id });

    const shortCadenceCol = await buildCollection({
      teamId: team.id,
      userId: admin.id,
    });
    await server.post("/api/collections.update", admin, {
      body: { id: shortCadenceCol.id, verificationCadenceDays: 5 },
    });

    const longCadenceCol = await buildCollection({
      teamId: team.id,
      userId: admin.id,
    });
    await server.post("/api/collections.update", admin, {
      body: { id: longCadenceCol.id, verificationCadenceDays: 30 },
    });

    const unverifiedDoc = await buildDocument({
      teamId: team.id,
      userId: admin.id,
      collectionId: shortCadenceCol.id,
      title: "Unverified Doc",
    });
    const staleDoc = await buildDocument({
      teamId: team.id,
      userId: admin.id,
      collectionId: shortCadenceCol.id,
      title: "Stale Doc",
    });
    const freshShortDoc = await buildDocument({
      teamId: team.id,
      userId: admin.id,
      collectionId: shortCadenceCol.id,
      title: "Fresh Short Doc",
    });
    const freshLongDoc = await buildDocument({
      teamId: team.id,
      userId: admin.id,
      collectionId: longCadenceCol.id,
      title: "Fresh Long Doc (10d old in 30d col)",
    });

    for (const d of [staleDoc, freshShortDoc, freshLongDoc]) {
      await server.post("/api/documents.verify", admin, {
        body: { id: d.id },
      });
    }

    const tenDaysAgo = subDays(new Date(), 10);
    await backdateDocumentVerification(staleDoc.id, tenDaysAgo);
    await backdateDocumentVerification(freshLongDoc.id, tenDaysAgo);

    // Cross-collection filter: stale -> only staleDoc (freshLongDoc is 10d old but in 30d col!)
    const staleList = await server.post("/api/documents.list", admin, {
      body: { verificationStatus: "stale" },
    });
    const staleIds = (await staleList.json()).data.map(
      (d: { id: string }) => d.id
    );
    expect(staleIds).toEqual([staleDoc.id]);

    // Cross-collection filter: verified -> freshShortDoc + freshLongDoc
    const verifiedList = await server.post("/api/documents.list", admin, {
      body: { verificationStatus: "verified" },
    });
    const verifiedIds = (await verifiedList.json()).data.map(
      (d: { id: string }) => d.id
    );
    expect(verifiedIds.sort()).toEqual(
      [freshShortDoc.id, freshLongDoc.id].sort()
    );

    // Collection-scoped filter: unverified in shortCadenceCol -> only unverifiedDoc
    const unverifiedList = await server.post("/api/documents.list", admin, {
      body: {
        collectionId: shortCadenceCol.id,
        verificationStatus: "unverified",
      },
    });
    const unverifiedIds = (await unverifiedList.json()).data.map(
      (d: { id: string }) => d.id
    );
    expect(unverifiedIds).toEqual([unverifiedDoc.id]);
  });

  it("re-evaluates cadence on authorized cross-collection move and clears verification when mover lacks destination verify authority", async () => {
    const team = await buildTeam();
    const admin = await buildAdmin({ teamId: team.id });
    const contributor = await buildUser({ teamId: team.id });

    const openCollection = await buildCollection({
      teamId: team.id,
      userId: admin.id,
      permission: CollectionPermission.ReadWrite,
    });
    const adminVerifiedCollection = await buildCollection({
      teamId: team.id,
      userId: admin.id,
      permission: CollectionPermission.ReadWrite,
    });
    await server.post("/api/collections.update", admin, {
      body: {
        id: adminVerifiedCollection.id,
        verificationPermission: "admin",
        verificationCadenceDays: 5,
      },
    });

    // Case 1: Contributor moves a verified parent + verified child into an "admin"-verified collection -> verification cleared!
    const parentByContrib = await buildDocument({
      teamId: team.id,
      userId: contributor.id,
      collectionId: openCollection.id,
    });
    const childByContrib = await buildDocument({
      teamId: team.id,
      userId: contributor.id,
      collectionId: openCollection.id,
      parentDocumentId: parentByContrib.id,
    });
    await server.post("/api/documents.verify", contributor, {
      body: { id: parentByContrib.id, note: "Self-verified parent" },
    });
    await server.post("/api/documents.verify", contributor, {
      body: { id: childByContrib.id, note: "Self-verified child" },
    });

    const contribMoveRes = await server.post(
      "/api/documents.move",
      contributor,
      {
        body: {
          id: parentByContrib.id,
          collectionId: adminVerifiedCollection.id,
        },
      }
    );
    expect(contribMoveRes.status).toBe(200);

    for (const movedId of [parentByContrib.id, childByContrib.id]) {
      const infoRes = await server.post("/api/documents.info", admin, {
        body: { id: movedId },
      });
      const payload = unwrapDocumentPayload(await infoRes.json());
      expect(payload.verifiedAt).toBeNull();
      expect(payload.verifiedBy).toBeNull();
      expect(payload.verificationNote).toBeNull();
      expect(payload.verificationStatus).toBe("unverified");
    }

    // Case 2: Admin moves a 7-day-old verified doc into the 5-day cadence collection -> preserved & immediately "stale"
    const adminDoc = await buildDocument({
      teamId: team.id,
      userId: admin.id,
      collectionId: openCollection.id,
    });
    await server.post("/api/documents.verify", admin, {
      body: { id: adminDoc.id, note: "Admin verified" },
    });
    await backdateDocumentVerification(adminDoc.id, subDays(new Date(), 7));

    const adminMoveRes = await server.post("/api/documents.move", admin, {
      body: {
        id: adminDoc.id,
        collectionId: adminVerifiedCollection.id,
      },
    });
    expect(adminMoveRes.status).toBe(200);

    const movedAdminInfo = await server.post("/api/documents.info", admin, {
      body: { id: adminDoc.id },
    });
    const movedAdminPayload = unwrapDocumentPayload(
      await movedAdminInfo.json()
    );
    expect(movedAdminPayload.verifiedAt).toBeTruthy();
    expect(movedAdminPayload.verifiedBy?.id).toBe(admin.id);
    expect(movedAdminPayload.verificationStatus).toBe("stale");
  });
});
