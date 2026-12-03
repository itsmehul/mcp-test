import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

export const databasePath = path.join(process.cwd(), "data", "app.db");

function createDatabase() {
  const url = process.env.TURSO_DATABASE_URL;
  const client = url
    ? createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
    : createClient({ url: `file:${databasePath}` });
  if (!url) fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  return drizzle(client, { schema });
}

const globalForDatabase = globalThis as unknown as {
  sportbnkDatabase?: ReturnType<typeof createDatabase>;
};

export const db = globalForDatabase.sportbnkDatabase ?? createDatabase();

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.sportbnkDatabase = db;
}
