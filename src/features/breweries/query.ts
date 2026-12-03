import { and, asc, count, desc, eq, sql, type SQL } from "drizzle-orm";
import { breweries, datasetSyncs } from "./schema";
import { db } from "../records/client";

export type BreweryFilters = {
  name?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  breweryType?: string;
};

// =========================================================================
// #region 1. ENTRY POINT
// Search, read one brewery, or count the catalog
// =========================================================================

export function searchBreweries(filters: BreweryFilters, limit: number, offset: number) {
  const where = filterWhere(filters);
  const rows = db
    .select()
    .from(breweries)
    .where(where)
    .orderBy(asc(breweries.name))
    .limit(limit)
    .offset(offset)
    .all();
  const total = db.select({ value: count() }).from(breweries).where(where).get()?.value ?? 0;
  return {
    total,
    offset,
    limit,
    breweries: rows.map(presentBrewery),
  };
}

export function getBrewery(id: string) {
  const row = db.select().from(breweries).where(eq(breweries.id, id)).get();
  return row ? presentBrewery(row) : null;
}

export function summarizeBreweries(filters: BreweryFilters) {
  const where = filterWhere(filters);
  const total = db.select({ value: count() }).from(breweries).where(where).get()?.value ?? 0;
  return {
    total,
    byType: grouped(breweries.breweryType, where),
    byCountry: grouped(breweries.country, where),
    byState: grouped(breweries.stateProvince, where),
  };
}

export function catalogStatus() {
  const total = db.select({ value: count() }).from(breweries).get()?.value ?? 0;
  const latest = db
    .select()
    .from(datasetSyncs)
    .orderBy(desc(datasetSyncs.syncedAt))
    .limit(1)
    .get();
  return {
    total,
    source: latest?.source ?? null,
    syncedAt: latest?.syncedAt ?? null,
  };
}

// #endregion

// =========================================================================
// #region 2. FILTERS
// Case-insensitive contains, plus type equality
// =========================================================================

function filterWhere(filters: BreweryFilters) {
  const clauses: SQL[] = [];
  const name = clean(filters.name);
  const city = clean(filters.city);
  const state = clean(filters.state);
  const country = clean(filters.country);
  const postalCode = clean(filters.postalCode);
  const breweryType = clean(filters.breweryType);
  if (name) clauses.push(contains(breweries.name, name));
  if (city) clauses.push(contains(breweries.city, city));
  if (state) clauses.push(contains(breweries.stateProvince, state));
  if (country) clauses.push(contains(breweries.country, country));
  if (postalCode) clauses.push(contains(breweries.postalCode, postalCode));
  if (breweryType) clauses.push(eq(breweries.breweryType, breweryType));
  return clauses.length > 0 ? and(...clauses) : undefined;
}

type TextColumn =
  | typeof breweries.name
  | typeof breweries.city
  | typeof breweries.stateProvince
  | typeof breweries.country
  | typeof breweries.postalCode;

type GroupColumn =
  | typeof breweries.breweryType
  | typeof breweries.country
  | typeof breweries.stateProvince;

function contains(column: TextColumn, value: string) {
  const pattern = `%${value.toLowerCase().replace(/[\\%_]/g, (mark) => `\\${mark}`)}%`;
  return sql`lower(${column}) like ${pattern} escape '\\'`;
}

function clean(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function grouped(column: GroupColumn, where: SQL | undefined) {
  return db
    .select({ label: column, count: count() })
    .from(breweries)
    .where(where)
    .groupBy(column)
    .orderBy(desc(count()))
    .limit(8)
    .all();
}

function presentBrewery(row: typeof breweries.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    breweryType: row.breweryType,
    address: row.address1,
    city: row.city,
    stateProvince: row.stateProvince,
    postalCode: row.postalCode,
    country: row.country,
    phone: row.phone,
    websiteUrl: row.websiteUrl,
    longitude: row.longitude,
    latitude: row.latitude,
  };
}

// #endregion
