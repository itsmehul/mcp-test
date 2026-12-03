import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

export const databasePath = path.join(process.cwd(), "data", "app.db");

function createDatabase() {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const sqlite = new Database(databasePath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  return drizzle(sqlite, { schema });
}

const globalForDatabase = globalThis as unknown as {
  sportbnkDatabase?: ReturnType<typeof createDatabase>;
};

export const db = globalForDatabase.sportbnkDatabase ?? createDatabase();

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.sportbnkDatabase = db;
}
