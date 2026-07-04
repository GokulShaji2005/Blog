import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

// Load env variables from .env.local
dotenv.config({ path: ".env.local" });

if (!process.env.DATABASE_URL) {
  console.warn("⚠️ DATABASE_URL is not set in environment variables");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dbCredentials: {
    url: process.env.DATABASE_URL || "",
  },
});
