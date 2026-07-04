import { db } from "../src/db/index";
import { sql } from "drizzle-orm";

async function main() {
  try {
    console.log("Dropping tables...");
    await db.execute(sql`DROP TABLE IF EXISTS accounts CASCADE;`);
    await db.execute(sql`DROP TABLE IF EXISTS sessions CASCADE;`);
    await db.execute(sql`DROP TABLE IF EXISTS verification_tokens CASCADE;`);
    await db.execute(sql`DROP TABLE IF EXISTS likes CASCADE;`);
    await db.execute(sql`DROP TABLE IF EXISTS comments CASCADE;`);
    await db.execute(sql`DROP TABLE IF EXISTS post_categories_link CASCADE;`);
    await db.execute(sql`DROP TABLE IF EXISTS posts CASCADE;`);
    await db.execute(sql`DROP TABLE IF EXISTS categories CASCADE;`);
    await db.execute(sql`DROP TABLE IF EXISTS users CASCADE;`);
    console.log("All tables dropped successfully.");
    process.exit(0);
  } catch (err) {
    console.error("Error dropping tables:", err);
    process.exit(1);
  }
}

main();
