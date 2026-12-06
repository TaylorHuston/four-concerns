import {
  CollectionPermission,
  DocumentPermission,
} from "@shared/types";
import type { Collection, User } from "@server/models";
import { Document, UserMembership } from "@server/models";
import { sequelize } from "@server/storage/database";

export async function grantCollectionPermission(
  actor: User,
  collection: Collection,
  permission: CollectionPermission,
  createdById: string = collection.createdById ?? actor.id
) {
  return UserMembership.create({
    userId: actor.id,
    collectionId: collection.id,
    permission,
    createdById,
  });
}

export async function grantDocumentPermission(
  actor: User,
  document: Document,
  permission: DocumentPermission,
  createdById: string = document.createdById
) {
  return UserMembership.create({
    userId: actor.id,
    documentId: document.id,
    permission,
    createdById,
  });
}

/**
 * Backdates a document's verification timestamp without triggering model save
 * hooks so time-derived staleness can be tested deterministically across both
 * SQL and application-layer implementations.
 */
export async function backdateDocumentVerification(
  documentId: string,
  verifiedAt: Date
) {
  const docAttributes = Document.getAttributes() as Record<string, unknown>;
  if ("verifiedAt" in docAttributes) {
    await Document.unscoped().update(
      { verifiedAt } as unknown as Partial<Document>,
      {
        where: { id: documentId },
        silent: true,
        hooks: false,
      }
    );
    return;
  }

  for (const model of Object.values(sequelize.models)) {
    const attrs = model.getAttributes();
    if ("documentId" in attrs && "verifiedAt" in attrs) {
      await model.unscoped().update(
        { verifiedAt },
        {
          where: { documentId },
          silent: true,
          hooks: false,
        }
      );
      return;
    }
  }

  throw new Error(
    "Could not locate verifiedAt attribute on Document or any associated Sequelize model"
  );
}

export function unwrapDocumentPayload(
  body: Record<string, any>
): Record<string, any> {
  if (
    body?.data &&
    typeof body.data === "object" &&
    "document" in body.data &&
    body.data.document &&
    typeof body.data.document === "object"
  ) {
    return body.data.document as Record<string, any>;
  }
  return (body?.data ?? {}) as Record<string, any>;
}

export function findAbilities(
  body: Record<string, any>,
  id: string
): Record<string, any> | undefined {
  if (!Array.isArray(body?.policies)) {
    return undefined;
  }
  const match = body.policies.find((entry: any) => entry?.id === id);
  return match?.abilities;
}
