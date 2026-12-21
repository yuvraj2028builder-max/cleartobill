import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

type Database = NodePgDatabase<Record<string, never>>;

const globalForDb = globalThis as typeof globalThis & {
  __cleartobillPool?: Pool;
  __cleartobillDb?: Database;
  __cleartobillSchema?: Promise<void>;
};

/** True when DATABASE_URL is set. Routes use this to run in preview mode otherwise. */
export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Lazily creates the pool so importing this module never requires a database.
 * That keeps `next build` (and Vercel deploys without env vars) from failing.
 */
export function getDb(): Database {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!globalForDb.__cleartobillDb) {
    globalForDb.__cleartobillPool = new Pool({ connectionString: databaseUrl });
    globalForDb.__cleartobillDb = drizzle(globalForDb.__cleartobillPool);
  }
  return globalForDb.__cleartobillDb;
}

/** Creates the workspace table on first use so a fresh database works out of the box. */
export async function ensureSchema() {
  const db = getDb();
  if (!globalForDb.__cleartobillSchema) {
    globalForDb.__cleartobillSchema = db
      .execute(sql`
        create table if not exists bill_spaces (
          id text primary key,
          records jsonb not null,
          version integer not null
        )
      `)
      .then(() => undefined)
      .catch((error: unknown) => {
        globalForDb.__cleartobillSchema = undefined;
        throw error;
      });
  }
  await globalForDb.__cleartobillSchema;
  return db;
}
