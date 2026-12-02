import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * One shared connection pool per server process.
 *
 * `prepare: false` keeps us compatible with Neon's pooled (PgBouncer)
 * connection string, which is what you should use in production.
 */
function createDb(url: string) {
  const client = postgres(url, {
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 15,
  });
  return { client, db: drizzle(client, { schema, casing: "snake_case" }) };
}

type DbBundle = ReturnType<typeof createDb>;
const globalForDb = globalThis as unknown as { __lanternDb?: DbBundle };

function bundle(): DbBundle {
  if (!globalForDb.__lanternDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. See docs/SETUP.md.");
    globalForDb.__lanternDb = createDb(url);
  }
  return globalForDb.__lanternDb;
}

export type Db = DbBundle["db"];

/** Lazily-created database handle (so builds don't need a database). */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop, receiver) {
    return Reflect.get(bundle().db, prop, receiver);
  },
});

export async function closeDb() {
  if (globalForDb.__lanternDb) {
    await globalForDb.__lanternDb.client.end({ timeout: 5 });
    globalForDb.__lanternDb = undefined;
  }
}

export { schema };
