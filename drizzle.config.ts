import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/features/records/schema.ts",
  out: "./src/features/records/migrations",
  dbCredentials: {
    url: "./data/app.db",
  },
});
