import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "../auth/schema";

export const ORG_KINDS = ["club", "league", "federation", "agency", "brand"] as const;

export const organisations = sqliteTable(
  "organisation",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    sport: text("sport").notNull(),
    league: text("league").notNull(),
    country: text("country").notNull(),
    region: text("region").notNull(),
    city: text("city").notNull(),
    kind: text("kind").notNull(),
  },
  (table) => [
    index("organisation_name_idx").on(table.name),
    index("organisation_sport_idx").on(table.sport),
    index("organisation_league_idx").on(table.league),
    index("organisation_country_idx").on(table.country),
    index("organisation_region_idx").on(table.region),
    index("organisation_kind_idx").on(table.kind),
  ],
);

export const people = sqliteTable(
  "person",
  {
    id: text("id").primaryKey(),
    organisationId: text("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    role: text("role").notNull(),
    sport: text("sport").notNull(),
    league: text("league").notNull(),
    region: text("region").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
  },
  (table) => [
    index("person_org_idx").on(table.organisationId),
    index("person_name_idx").on(table.name),
    index("person_role_idx").on(table.role),
    index("person_sport_idx").on(table.sport),
    index("person_league_idx").on(table.league),
    index("person_region_idx").on(table.region),
  ],
);

export const lists = sqliteTable(
  "saved_list",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("saved_list_user_idx").on(table.userId)],
);

export const listItems = sqliteTable(
  "saved_list_item",
  {
    id: text("id").primaryKey(),
    listId: text("list_id")
      .notNull()
      .references(() => lists.id, { onDelete: "cascade" }),
    organisationId: text("organisation_id").references(() => organisations.id, {
      onDelete: "cascade",
    }),
    personId: text("person_id").references(() => people.id, { onDelete: "cascade" }),
  },
  (table) => [
    index("saved_list_item_list_idx").on(table.listId),
    uniqueIndex("saved_list_item_org_idx").on(table.listId, table.organisationId),
    uniqueIndex("saved_list_item_person_idx").on(table.listId, table.personId),
  ],
);

export const reveals = sqliteTable(
  "contact_reveal",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    revealedAt: integer("revealed_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [uniqueIndex("contact_reveal_user_person_idx").on(table.userId, table.personId)],
);
