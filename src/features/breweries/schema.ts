import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const breweries = sqliteTable(
  "brewery",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    breweryType: text("brewery_type").notNull(),
    address1: text("address_1"),
    city: text("city").notNull(),
    stateProvince: text("state_province").notNull(),
    postalCode: text("postal_code").notNull(),
    country: text("country").notNull(),
    phone: text("phone"),
    websiteUrl: text("website_url"),
    longitude: real("longitude"),
    latitude: real("latitude"),
  },
  (table) => [
    index("brewery_name_idx").on(table.name),
    index("brewery_city_idx").on(table.city),
    index("brewery_state_idx").on(table.stateProvince),
    index("brewery_country_idx").on(table.country),
    index("brewery_type_idx").on(table.breweryType),
    index("brewery_postal_idx").on(table.postalCode),
  ],
);

export const datasetSyncs = sqliteTable("dataset_sync", {
  id: text("id").primaryKey(),
  source: text("source").notNull(),
  rowCount: integer("row_count").notNull(),
  syncedAt: integer("synced_at", { mode: "timestamp_ms" }).notNull(),
});
