import { db } from "../records/client";
import { ORGANISATIONS, peopleForCatalog } from "./catalog";
import { organisations, people } from "./schema";

export function ensureCatalog() {
  const roster = peopleForCatalog();
  const existingOrgIds = new Set(
    db.select({ id: organisations.id }).from(organisations).all().map((row) => row.id),
  );
  const existingPersonIds = new Set(
    db.select({ id: people.id }).from(people).all().map((row) => row.id),
  );
  const missingOrgs = ORGANISATIONS.filter((row) => !existingOrgIds.has(row.id));
  const missingPeople = roster.filter((row) => !existingPersonIds.has(row.id));
  if (missingOrgs.length === 0 && missingPeople.length === 0) return;
  db.transaction((tx) => {
    if (missingOrgs.length > 0) tx.insert(organisations).values(missingOrgs).run();
    if (missingPeople.length > 0) tx.insert(people).values(missingPeople).run();
  });
}
