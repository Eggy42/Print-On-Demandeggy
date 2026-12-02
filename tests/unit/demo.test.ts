import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { clearDemoData, hasDemoData, seedDemoData } from "@/lib/data/demo";
import { db } from "@/lib/db";

const BUSINESS_TABLES = ["trends", "trend_observations", "opportunities", "etsy_shops", "designs", "products", "listings", "orders", "approvals", "notifications", "agent_runs"];

describe("demo data", () => {
  it("is always flagged is_demo and is fully removable", async () => {
    await seedDemoData();
    expect(await hasDemoData()).toBe(true);
    for (const t of BUSINESS_TABLES) {
      const [row] = await db.execute<{ real: number }>(sql.raw(`select count(*)::int as real from ${t} where is_demo = false`));
      expect(row.real, `${t} has unflagged demo rows`).toBe(0);
    }
    await clearDemoData();
    expect(await hasDemoData()).toBe(false);
    for (const t of [...BUSINESS_TABLES, "etsy_listing_snapshots", "listing_daily_metrics"]) {
      const [row] = await db.execute<{ n: number }>(sql.raw(`select count(*)::int as n from ${t}`));
      expect(row.n, `${t} not cleared`).toBe(0);
    }
  });

  it("never touches real rows when clearing", async () => {
    await db.execute(sql`insert into trends (slug, name) values ('real-trend', 'Real trend')`);
    await seedDemoData();
    await clearDemoData();
    const [row] = await db.execute<{ n: number }>(sql`select count(*)::int as n from trends`);
    expect(row.n).toBe(1);
  });
});
