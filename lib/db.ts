import "server-only";
import { neon } from "@neondatabase/serverless";

// values in ${...} are sent as parameters, so they can never run as SQL
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing");
  return neon(url);
}
