import { db } from "../records/client";
import { ORGANISATIONS, peopleForCatalog } from "./catalog";
import { organisations, people } from "./schema";

export async function ensureCatalog() {
  const roster = peopleForCatalog();
  const existingOrgIds = new Set(
    (await db.select({ id: organisations.id }).from(organisations)).map((row) => row.id),
  );
  const existingPersonIds = new Set((await db.select({ id: people.id }).from(people)).map((row) => row.id));
  const missingOrgs = ORGANISATIONS.filter((row) => !existingOrgIds.has(row.id));
  const missingPeople = roster.filter((row) => !existingPersonIds.has(row.id));
  if (missingOrgs.length === 0 && missingPeople.length === 0) return;
  await db.transaction(async (tx) => {
    if (missingOrgs.length > 0) await tx.insert(organisations).values(missingOrgs);
    if (missingPeople.length > 0) await tx.insert(people).values(missingPeople);
  });
}
