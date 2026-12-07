import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: "./api/_lib/schema.ts",
  out: "./drizzle",
});
