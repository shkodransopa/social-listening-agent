import "server-only";
import { neon } from "@neondatabase/serverless";

// Returns Neon's sql function: await sql`SELECT * FROM leads WHERE status = ${status}`.
// Values in ${...} are sent apart from the SQL text, so they can never run as SQL.
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing");
  return neon(url);
}
