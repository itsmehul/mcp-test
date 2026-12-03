import { count } from "drizzle-orm";
import { db } from "../records/client";
import { ORGANISATIONS, peopleForCatalog } from "./catalog";
import { organisations, people } from "./schema";

export function ensureCatalog() {
  const existing = db.select({ value: count() }).from(organisations).get()?.value ?? 0;
  if (existing > 0) return;
  const roster = peopleForCatalog();
  db.transaction((tx) => {
    tx.insert(organisations).values(ORGANISATIONS).run();
    tx.insert(people).values(roster).run();
  });
}
