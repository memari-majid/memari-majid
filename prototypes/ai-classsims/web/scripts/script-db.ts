/**
 * TCP Postgres client for CLI scripts only (seed:admin, migrations).
 * Not imported by Next.js app code.
 */
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

import * as schema from "../src/lib/db/schema";

let pool: pg.Pool | null = null;

export function getScriptDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required (check web/.env.local).");
  if (!pool) {
    pool = new pg.Pool({
      connectionString: url,
      ssl: url.includes("neon.tech") ? { rejectUnauthorized: false } : undefined,
      max: 3,
    });
  }
  return drizzle(pool, { schema });
}

export async function closeScriptDb(): Promise<void> {
  if (pool) { await pool.end(); pool = null; }
}
