// Creates the database tables from db/schema.sql.
// Run it with: npm run db:setup (it reads DATABASE_URL from .env.local)
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is missing in .env.local");
  process.exitCode = 1;
} else {
  const sql = neon(url);
  const schema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");

  // Run the statements one by one: they are separated by ";" at the end of a line.
  // Parts that are only comments are skipped.
  const statements = schema
    .split(/;\s*$/m)
    .filter((part) => part.replace(/--.*$/gm, "").trim() !== "");

  for (const statement of statements) {
    await sql.query(statement);
  }
  console.log(`Done: ${statements.length} statements ran.`);
}
