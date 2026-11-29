import "server-only";
import { neon } from "@neondatabase/serverless";

// Returns the function we use to run SQL on our Neon database, for example:
//   const sql = db();
//   const rows = await sql`SELECT * FROM leads WHERE status = ${status}`;
// Values in ${...} are sent separately from the SQL text, so a value like
// "x'); DROP TABLE leads;--" is stored as plain text, never run as SQL.
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing");
  return neon(url);
}
