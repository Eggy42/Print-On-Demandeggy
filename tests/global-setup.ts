import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

/** Bring the TEST database up to the latest schema once per test run. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? "postgres://lantern:lantern_dev@localhost:5432/lantern_test";
  if (!/test/i.test(url)) throw new Error("Refusing to run tests against a database whose URL doesn't contain 'test'.");
  const client = postgres(url, { max: 1, onnotice: () => {} });
  await migrate(drizzle(client), { migrationsFolder: "drizzle" });
  await client.end();
}
