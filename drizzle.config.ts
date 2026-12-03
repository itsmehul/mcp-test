import { defineConfig } from "drizzle-kit";

const url = process.env.TURSO_DATABASE_URL;

export default defineConfig({
  dialect: url ? "turso" : "sqlite",
  schema: "./src/features/records/schema.ts",
  out: "./src/features/records/migrations",
  dbCredentials: url
    ? { url, authToken: process.env.TURSO_AUTH_TOKEN! }
    : { url: "./data/app.db" },
});
