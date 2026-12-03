import { count, desc, eq } from "drizzle-orm";
import { db } from "../records/client";
import { getList } from "./query";
import { listItems, lists } from "./schema";
import { ensureCatalog } from "./seed";

export async function listSavedLists(userId: string) {
  await ensureCatalog();
  return db
    .select({
      id: lists.id,
      name: lists.name,
      people: count(listItems.personId),
      organisations: count(listItems.organisationId),
    })
    .from(lists)
    .leftJoin(listItems, eq(listItems.listId, lists.id))
    .where(eq(lists.userId, userId))
    .groupBy(lists.id)
    .orderBy(desc(lists.updatedAt));
}

export function getSavedList(userId: string, listId: string) {
  return getList(userId, listId);
}
