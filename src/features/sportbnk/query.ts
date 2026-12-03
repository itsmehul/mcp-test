import { and, asc, count, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "../records/client";
import { ensureCatalog } from "./seed";
import { listItems, lists, organisations, people, reveals, type ORG_KINDS } from "./schema";
import { DEPARTMENTS, classifyRole, type Department, type Seniority } from "./taxonomy";

export type OrgKind = (typeof ORG_KINDS)[number];

export type OrganisationFilters = {
  name?: string;
  sport?: string;
  league?: string;
  country?: string;
  region?: string;
  kind?: string;
};

export type PersonFilters = {
  name?: string;
  sport?: string;
  league?: string;
  region?: string;
  role?: string;
  organisation?: string;
  seniority?: Seniority;
  department?: Department;
};

const PAGE_CAP = 25;

// =========================================================================
// #region 1. ENTRY POINT
// Search the catalog, manage lists, or reveal a contact
// =========================================================================

export async function catalogStatus() {
  await ensureCatalog();
  const organisationsCount = (await one(db.select({ value: count() }).from(organisations)))?.value ?? 0;
  const peopleCount = (await one(db.select({ value: count() }).from(people)))?.value ?? 0;
  return { organisations: organisationsCount, people: peopleCount };
}

export async function searchOrganisations(filters: OrganisationFilters, limit = 20, offset = 0) {
  await ensureCatalog();
  const where = organisationWhere(filters);
  const take = clamp(limit);
  const rows = await db
    .select()
    .from(organisations)
    .where(where)
    .orderBy(asc(organisations.name))
    .limit(take)
    .offset(Math.max(0, offset));
  const total = (await one(db.select({ value: count() }).from(organisations).where(where)))?.value ?? 0;
  return { total, limit: take, offset: Math.max(0, offset), organisations: rows };
}

export async function searchPeople(filters: PersonFilters, limit = 20, offset = 0) {
  await ensureCatalog();
  const take = clamp(limit);
  const skip = Math.max(0, offset);
  const rows = await peopleRows(filters);
  const matched = rows.filter((row) => roleMatches(row.role, filters));
  return {
    total: matched.length,
    limit: take,
    offset: skip,
    people: matched.slice(skip, skip + take).map(presentPerson),
  };
}

const LIST_CAP = 50;

export async function previewPeople(leagueName: string, seniorities: Seniority[], departments: string[]) {
  const collected = await collectMatchedPeople(leagueName, seniorities, departments);
  return {
    total: collected.matched.length,
    facets: collected.facets,
    unknownDepartments: collected.unknownDepartments,
    narrowerTotal: collected.narrowerTotal,
    sample: collected.matched.slice(0, 5).map((row) => ({
      id: row.id,
      name: maskName(row.name),
      role: row.role,
      seniority: row.seniority,
      department: row.department,
      organisation: row.organisationName,
    })),
    personIds: collected.matched.slice(0, LIST_CAP).map((row) => row.id),
  };
}

export async function previewPersonSearch(filters: PersonFilters) {
  await ensureCatalog();
  const matched = (await peopleRows(filters)).filter((row) => roleMatches(row.role, filters));
  return {
    total: matched.length,
    sample: matched.slice(0, 5).map((row) => ({
      id: row.id,
      name: maskName(row.name),
      role: row.role,
      organisation: row.organisationName,
    })),
    personIds: matched.slice(0, LIST_CAP).map((row) => row.id),
  };
}

export async function pageMatchedPeople(leagueName: string, seniorities: Seniority[], departments: string[]) {
  const collected = await collectMatchedPeople(leagueName, seniorities, departments);
  return {
    total: collected.matched.length,
    limit: PAGE_CAP,
    people: collected.matched.slice(0, PAGE_CAP).map(presentPerson),
    personIds: collected.matched.slice(0, LIST_CAP).map((row) => row.id),
  };
}

export async function createList(
  userId: string,
  name: string,
  organisationIds: string[] = [],
  personIds: string[] = [],
) {
  await ensureCatalog();
  const missing = await missingIds(organisationIds, personIds);
  if (missing) return { ok: false as const, ...missing };
  const now = new Date();
  const id = crypto.randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(lists).values({ id, userId, name, createdAt: now, updatedAt: now });
    await insertItems(tx, id, organisationIds, personIds);
  });
  return { ok: true as const, list: await readList(userId, id) };
}

export async function updateList(
  userId: string,
  listId: string,
  input: {
    name?: string;
    addOrganisationIds?: string[];
    addPersonIds?: string[];
    removeOrganisationIds?: string[];
    removePersonIds?: string[];
  },
) {
  await ensureCatalog();
  const existing = await ownedList(userId, listId);
  if (!existing) return { ok: false as const, error: "List not found." };
  const addOrganisations = unique(input.addOrganisationIds);
  const addPeople = unique(input.addPersonIds);
  const missing = await missingIds(addOrganisations, addPeople);
  if (missing) return { ok: false as const, ...missing };
  await db.transaction(async (tx) => {
    await tx
      .update(lists)
      .set({
        name: input.name?.trim() || existing.name,
        updatedAt: new Date(),
      })
      .where(eq(lists.id, listId));
    const removeOrganisations = unique(input.removeOrganisationIds);
    const removePeople = unique(input.removePersonIds);
    if (removeOrganisations.length > 0) {
      await tx
        .delete(listItems)
        .where(and(eq(listItems.listId, listId), inArray(listItems.organisationId, removeOrganisations)));
    }
    if (removePeople.length > 0) {
      await tx
        .delete(listItems)
        .where(and(eq(listItems.listId, listId), inArray(listItems.personId, removePeople)));
    }
    await insertItems(tx, listId, addOrganisations, addPeople);
  });
  return { ok: true as const, list: await readList(userId, listId) };
}

export async function getList(userId: string, listId: string) {
  await ensureCatalog();
  const list = await readList(userId, listId);
  if (!list) return { found: false as const, id: listId };
  return { found: true as const, list };
}

export async function lookupContact(userId: string, personId: string) {
  await ensureCatalog();
  const person = await one(db.select().from(people).where(eq(people.id, personId)));
  if (!person) return { found: false as const, id: personId };
  const prior = await one(
    db
      .select()
      .from(reveals)
      .where(and(eq(reveals.userId, userId), eq(reveals.personId, personId))),
  );
  return {
    found: true as const,
    alreadyRevealed: Boolean(prior),
    contact: await presentContact(person),
  };
}

export async function recordReveal(userId: string, personId: string) {
  await db
    .insert(reveals)
    .values({ userId, personId, revealedAt: new Date() })
    .onConflictDoNothing();
}

export async function revealedContacts(userId: string, personIds: string[]) {
  await ensureCatalog();
  if (personIds.length === 0) return [];
  const unlocked = await db
    .select({ personId: reveals.personId })
    .from(reveals)
    .where(and(eq(reveals.userId, userId), inArray(reveals.personId, personIds)));
  if (unlocked.length === 0) return [];
  const ids = unlocked.map((row) => row.personId);
  return db
    .select({ id: people.id, email: people.email, phone: people.phone })
    .from(people)
    .where(inArray(people.id, ids));
}

// #endregion

// =========================================================================
// #region 2. LISTS
// Members stay without email and phone
// =========================================================================

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function insertItems(tx: Tx, listId: string, organisationIds: string[], personIds: string[]) {
  const rows = [
    ...organisationIds.map((organisationId) => ({
      id: crypto.randomUUID(),
      listId,
      organisationId,
      personId: null,
    })),
    ...personIds.map((personId) => ({
      id: crypto.randomUUID(),
      listId,
      organisationId: null,
      personId,
    })),
  ];
  if (rows.length === 0) return;
  await tx.insert(listItems).values(rows).onConflictDoNothing();
}

async function readList(userId: string, listId: string) {
  const list = await ownedList(userId, listId);
  if (!list) return null;
  const items = await db.select().from(listItems).where(eq(listItems.listId, listId));
  const organisationIds = items.flatMap((item) => (item.organisationId ? [item.organisationId] : []));
  const personIds = items.flatMap((item) => (item.personId ? [item.personId] : []));
  const organisationRows =
    organisationIds.length === 0
      ? []
      : await db.select().from(organisations).where(inArray(organisations.id, organisationIds));
  const personRows =
    personIds.length === 0
      ? []
      : await db
          .select({
            id: people.id,
            name: people.name,
            role: people.role,
            sport: people.sport,
            region: people.region,
            organisationId: organisations.id,
            organisationName: organisations.name,
          })
          .from(people)
          .innerJoin(organisations, eq(people.organisationId, organisations.id))
          .where(inArray(people.id, personIds));
  return {
    id: list.id,
    name: list.name,
    organisations: organisationRows.map((row) => ({
      id: row.id,
      name: row.name,
      sport: row.sport,
      league: row.league,
      region: row.region,
      kind: row.kind,
    })),
    people: personRows.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      sport: row.sport,
      region: row.region,
      organisation: { id: row.organisationId, name: row.organisationName },
    })),
  };
}

async function presentContact(person: typeof people.$inferSelect) {
  const organisation = await one(
    db.select().from(organisations).where(eq(organisations.id, person.organisationId)),
  );
  return {
    id: person.id,
    name: person.name,
    role: person.role,
    organisation: organisation ? { id: organisation.id, name: organisation.name } : null,
    email: person.email,
    phone: person.phone,
  };
}

function ownedList(userId: string, listId: string) {
  return one(db.select().from(lists).where(and(eq(lists.id, listId), eq(lists.userId, userId))));
}

async function missingIds(organisationIds: string[], personIds: string[]) {
  const organisationsMissing = await absent(organisationIds, async (ids) =>
    (await db.select({ id: organisations.id }).from(organisations).where(inArray(organisations.id, ids))).map(
      (row) => row.id,
    ),
  );
  const peopleMissing = await absent(personIds, async (ids) =>
    (await db.select({ id: people.id }).from(people).where(inArray(people.id, ids))).map((row) => row.id),
  );
  if (organisationsMissing.length === 0 && peopleMissing.length === 0) return null;
  return {
    error: "Unknown catalogue ids.",
    missingOrganisationIds: organisationsMissing,
    missingPersonIds: peopleMissing,
  };
}

async function absent(ids: string[], present: (ids: string[]) => Promise<string[]>) {
  const uniqueIds = unique(ids);
  if (uniqueIds.length === 0) return [];
  const found = new Set(await present(uniqueIds));
  return uniqueIds.filter((id) => !found.has(id));
}

async function one<T>(query: Promise<T[]>) {
  const rows = await query;
  return rows[0];
}

function unique(ids: string[] | undefined) {
  return [...new Set((ids ?? []).map((id) => id.trim()).filter(Boolean))];
}

// #endregion

// =========================================================================
// #region 3. FILTERS
// Case-insensitive contains on the catalog columns
// =========================================================================

async function collectMatchedPeople(leagueName: string, seniorities: Seniority[], departments: string[]) {
  await ensureCatalog();
  const rows = (await peopleRows({ league: leagueName })).filter((row) => row.league === leagueName);
  const classified = rows.map((row) => ({ ...row, ...classifyRole(row.role) }));
  const inSeniority =
    seniorities.length === 0 ? classified : classified.filter((row) => seniorities.includes(row.seniority));
  const requested = departments.map((department) => department.trim()).filter(Boolean);
  const known = new Set<string>(DEPARTMENTS);
  const unknownDepartments = requested.filter((department) => !known.has(department));
  const selected = requested.filter((department): department is Department => known.has(department));
  const matched =
    requested.length === 0
      ? inSeniority
      : inSeniority.filter((row) => row.department !== "Other" && selected.includes(row.department));
  const facets = DEPARTMENTS.map((department) => ({
    department,
    contacts: inSeniority.filter((row) => row.department === department).length,
  })).filter((facet) => facet.contacts > 0);
  const narrower = inSeniority.filter(
    (row) =>
      (row.seniority === "C-Level" || row.seniority === "Director") &&
      (selected.length === 0 || (row.department !== "Other" && selected.includes(row.department))),
  );
  return { matched, facets, unknownDepartments, narrowerTotal: narrower.length };
}

function peopleRows(filters: PersonFilters) {
  return db
    .select({
      id: people.id,
      name: people.name,
      role: people.role,
      sport: people.sport,
      league: people.league,
      region: people.region,
      organisationId: organisations.id,
      organisationName: organisations.name,
    })
    .from(people)
    .innerJoin(organisations, eq(people.organisationId, organisations.id))
    .where(personWhere(filters))
    .orderBy(asc(people.name));
}

type PersonRow = Awaited<ReturnType<typeof peopleRows>>[number];

function presentPerson(row: PersonRow) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    sport: row.sport,
    league: row.league,
    region: row.region,
    organisation: { id: row.organisationId, name: row.organisationName },
  };
}

function roleMatches(role: string, filters: PersonFilters) {
  const classified = classifyRole(role);
  if (filters.seniority && classified.seniority !== filters.seniority) return false;
  if (filters.department && classified.department !== filters.department) return false;
  return true;
}

function maskName(name: string) {
  const [first, ...rest] = name.split(" ");
  if (!first || rest.length === 0) return "Hidden";
  return `${first.slice(0, 1)}. ${rest.join(" ")}`;
}

function organisationWhere(filters: OrganisationFilters) {
  const clauses: SQL[] = [];
  pushContains(clauses, organisations.name, filters.name);
  pushContains(clauses, organisations.sport, filters.sport);
  pushContains(clauses, organisations.league, filters.league);
  pushContains(clauses, organisations.country, filters.country);
  pushContains(clauses, organisations.region, filters.region);
  const kind = clean(filters.kind);
  if (kind) clauses.push(eq(organisations.kind, kind));
  return clauses.length > 0 ? and(...clauses) : undefined;
}

function personWhere(filters: PersonFilters) {
  const clauses: SQL[] = [];
  pushContains(clauses, people.name, filters.name);
  pushContains(clauses, people.sport, filters.sport);
  pushContains(clauses, people.league, filters.league);
  pushContains(clauses, people.region, filters.region);
  pushContains(clauses, people.role, filters.role);
  pushContains(clauses, organisations.name, filters.organisation);
  return clauses.length > 0 ? and(...clauses) : undefined;
}

type TextColumn =
  | typeof organisations.name
  | typeof organisations.sport
  | typeof organisations.league
  | typeof organisations.country
  | typeof organisations.region
  | typeof people.name
  | typeof people.sport
  | typeof people.league
  | typeof people.region
  | typeof people.role;

function pushContains(clauses: SQL[], column: TextColumn, value: string | undefined) {
  const text = clean(value);
  if (!text) return;
  const pattern = `%${text.toLowerCase().replace(/[\\%_]/g, (mark) => `\\${mark}`)}%`;
  clauses.push(sql`lower(${column}) like ${pattern} escape '\\'`);
}

function clean(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function clamp(limit: number) {
  return Math.min(PAGE_CAP, Math.max(1, limit));
}

// #endregion
