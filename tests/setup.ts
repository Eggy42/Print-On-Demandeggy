import { sql } from "drizzle-orm";
import { afterAll, beforeEach } from "vitest";
import { closeDb, db } from "@/lib/db";

const TABLES = [
  "agent_events", "ai_usage", "approvals", "notifications", "settings", "login_attempts", "research_cooldowns",
  "listing_daily_metrics", "orders", "listings", "products", "designs", "opportunities", "trend_observations",
  "trends", "etsy_listing_snapshots", "etsy_listings", "etsy_shop_snapshots", "etsy_shops", "agent_runs",
];

beforeEach(async () => {
  await db.execute(sql.raw(`truncate ${TABLES.join(", ")} restart identity cascade`));
});

afterAll(async () => {
  await closeDb();
});
