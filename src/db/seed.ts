import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { categories } from "./schema";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not defined in environment variables");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const db = drizzle(sql);

const defaultCategories = [
  { name: "Science", slug: "science" },
  { name: "Tech", slug: "tech" },
  { name: "Finance", slug: "finance" },
  { name: "Lifestyle", slug: "lifestyle" },
];

async function seed() {
  console.log("Seeding default categories...");

  try {
    for (const cat of defaultCategories) {
      // Check if it already exists, if not insert it
      await db
        .insert(categories)
        .values(cat)
        .onConflictDoNothing({ target: categories.name });
    }
    console.log("Seeding completed successfully!");
  } catch (error) {
    console.error("Error seeding categories:", error);
    process.exit(1);
  }
}

seed();
