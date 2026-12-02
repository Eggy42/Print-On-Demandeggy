import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  agentRuns,
  approvals,
  designs,
  etsyListingSnapshots,
  etsyListings,
  etsyShopSnapshots,
  etsyShops,
  listingDailyMetrics,
  listings,
  notifications,
  opportunities,
  orders,
  products,
  trendObservations,
  trends,
  type ScoreFactor,
} from "@/lib/db/schema";

/**
 * DEMO DATA — fictional, for previewing the dashboard before real integrations
 * are connected. Every row is written with is_demo = true, every shop name
 * starts with "Demo", and the UI shows a DEMO label wherever it appears.
 * Nothing here is real market or sales data.
 */

// Deterministic pseudo-random numbers so the demo looks the same every time.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const DAY = 86_400_000;

const DEMO_TRENDS = [
  { slug: "demo-coastal-cottage", name: "Coastal cottage decor", category: "Home decor", direction: "rising" as const, base: 38, slope: 3.1 },
  { slug: "demo-fishing-humor", name: "Fishing dad humor", category: "Apparel", direction: "stable" as const, base: 61, slope: 0.2 },
  { slug: "demo-trail-art", name: "Retro trail & mountain art", category: "Wall art", direction: "rising" as const, base: 44, slope: 1.8 },
  { slug: "demo-mushroom-cottagecore", name: "Mushroom cottagecore", category: "Apparel", direction: "declining" as const, base: 72, slope: -2.4 },
  { slug: "demo-pickleball", name: "Pickleball club style", category: "Apparel", direction: "rising" as const, base: 30, slope: 2.6 },
  { slug: "demo-dog-mom-custom", name: "Personalized dog-mom gifts", category: "Gifts", direction: "stable" as const, base: 66, slope: 0.4 },
];

function factors(seed: number, missing: string[]): ScoreFactor[] {
  const r = rng(seed);
  const f = (key: string, label: string, weight: number, evidenceType: ScoreFactor["evidenceType"], note: string): ScoreFactor => ({
    key,
    label,
    weight,
    evidenceType: missing.includes(key) ? "unavailable" : evidenceType,
    score: missing.includes(key) ? null : Math.round(35 + r() * 60),
    note: missing.includes(key) ? "Data unavailable — confidence lowered." : note,
  });
  return [
    f("demand", "Search demand", 0.2, "observed", "Demo: relative search interest index."),
    f("growth", "Demand growth", 0.15, "observed", "Demo: 8-week trend slope."),
    f("saturation", "Competitive saturation (inverted)", 0.15, "verified", "Demo: count of active competing listings."),
    f("engagement", "Customer engagement", 0.1, "observed", "Demo: favorites and review activity on top listings."),
    f("price", "Price competitiveness", 0.1, "observed", "Demo: observed price band vs. our cost."),
    f("seasonality", "Seasonal relevance", 0.1, "ai_inference", "Demo: proximity to the next buying season."),
    f("suitability", "Product suitability", 0.05, "ai_inference", "Demo: fit for print-on-demand products."),
    f("margin", "Estimated margin", 0.1, "estimated", "Demo: estimated from typical blank + shipping costs."),
    f("ip_risk", "IP risk (inverted)", 0.05, "ai_inference", "Demo: no trademarked phrases detected."),
  ];
}

export async function hasDemoData(): Promise<boolean> {
  const rows = await db.select({ id: trends.id }).from(trends).where(eq(trends.isDemo, true)).limit(1);
  return rows.length > 0;
}

export async function clearDemoData() {
  // Children first; cascades handle snapshots/observations/metrics.
  await db.delete(orders).where(eq(orders.isDemo, true));
  await db.delete(listingDailyMetrics).where(eq(listingDailyMetrics.isDemo, true));
  await db.delete(listings).where(eq(listings.isDemo, true));
  await db.delete(products).where(eq(products.isDemo, true));
  await db.delete(designs).where(eq(designs.isDemo, true));
  await db.delete(opportunities).where(eq(opportunities.isDemo, true));
  await db.delete(trends).where(eq(trends.isDemo, true));
  await db.delete(etsyListings).where(eq(etsyListings.isDemo, true));
  await db.delete(etsyShops).where(eq(etsyShops.isDemo, true));
  await db.delete(approvals).where(eq(approvals.isDemo, true));
  await db.delete(notifications).where(eq(notifications.isDemo, true));
  await db.delete(agentRuns).where(eq(agentRuns.isDemo, true));
}

export async function seedDemoData() {
  await clearDemoData();
  const r = rng(42);
  const now = Date.now();

  // Trends + 8 weekly observations each
  const trendRows = await db
    .insert(trends)
    .values(
      DEMO_TRENDS.map((t, i) => ({
        slug: t.slug,
        name: t.name,
        category: t.category,
        direction: t.direction,
        description: `Demo trend for previewing the dashboard (${t.category.toLowerCase()}).`,
        firstSeenAt: new Date(now - (60 - i * 7) * DAY),
        lastObservedAt: new Date(now - i * 3_600_000),
        isDemo: true,
      })),
    )
    .returning();

  for (const [i, t] of trendRows.entries()) {
    const spec = DEMO_TRENDS[i];
    await db.insert(trendObservations).values(
      Array.from({ length: 8 }, (_, w) => ({
        trendId: t.id,
        source: w % 2 ? "pinterest" : "google_trends",
        metric: "search_interest_index",
        value: Math.max(5, Math.round(spec.base + spec.slope * w * 2 + (r() - 0.5) * 6)),
        unit: "index 0-100",
        evidenceType: "observed" as const,
        confidence: 0.6,
        observedAt: new Date(now - (7 - w) * 7 * DAY),
        notes: "Demo observation",
        isDemo: true,
      })),
    );
    await db.insert(trendObservations).values({
      trendId: t.id,
      source: "etsy_api",
      metric: "competing_listings",
      value: Math.round(800 + r() * 24000),
      unit: "active listings",
      evidenceType: "verified",
      confidence: 0.9,
      observedAt: new Date(now - DAY),
      notes: "Demo observation",
      isDemo: true,
    });
  }

  // Opportunities
  const oppSpecs = [
    { t: 0, title: "Coastal cottage line-art prints", types: ["poster", "wall art", "mug"], score: 84, cls: "excellent", missing: [] as string[], margin: 46, season: "Spring–summer" },
    { t: 4, title: "Minimal pickleball club tees", types: ["t-shirt", "hat"], score: 77, cls: "promising", missing: ["engagement"], margin: 38, season: "Year-round, peaks spring" },
    { t: 2, title: "Retro trail map posters", types: ["poster", "sweatshirt"], score: 71, cls: "promising", missing: [], margin: 44, season: "Year-round" },
    { t: 5, title: "Custom pet-name dog mom sweatshirts", types: ["sweatshirt", "mug"], score: 58, cls: "highly_competitive", missing: [], margin: 35, season: "Q4 gifting" },
    { t: 1, title: "Fishing pun mugs", types: ["mug"], score: 49, cls: "needs_research", missing: ["demand", "price"], margin: 41, season: "Father's Day" },
    { t: 3, title: "Mushroom cottagecore hoodies", types: ["hoodie"], score: 32, cls: "declining", missing: [], margin: 33, season: "Autumn" },
  ] as const;

  const oppRows = await db
    .insert(opportunities)
    .values(
      oppSpecs.map((o, i) => ({
        title: o.title,
        trendId: trendRows[o.t].id,
        niche: DEMO_TRENDS[o.t].category,
        audience: "Demo audience description",
        productTypes: [...o.types],
        score: o.score,
        classification: o.cls,
        confidence: o.missing.length ? 0.45 : 0.7,
        factors: factors(100 + i, [...o.missing]),
        explanation: `DEMO EXPLANATION. Scored ${o.score}/100. ${
          o.missing.length ? `Missing data (${o.missing.join(", ")}) lowered confidence. ` : ""
        }This text shows where the scoring agent's written reasoning will appear.`,
        missingData: [...o.missing],
        ipRisk: "low" as const,
        estMarginPct: o.margin,
        seasonality: o.season,
        status: (o.score >= 70 ? "validated" : "new") as "validated" | "new",
        scoredAt: new Date(now - i * 5 * 3_600_000),
        isDemo: true,
      })),
    )
    .returning();

  // Shops, listings, snapshots
  const shopNames = ["Demo Saltmarsh Print Co", "Demo Ridgeline Goods", "Demo Paw & Thread"];
  const shopRows = await db
    .insert(etsyShops)
    .values(
      shopNames.map((name, i) => ({
        shopName: name,
        categories: [["Wall art", "Home decor"], ["Apparel", "Wall art"], ["Gifts", "Apparel"]][i],
        notes: "Fictional demo shop.",
        lastCheckedAt: new Date(now - i * 4 * 3_600_000),
        isDemo: true,
      })),
    )
    .returning();
  for (const [i, s] of shopRows.entries()) {
    await db.insert(etsyShopSnapshots).values(
      [28, 14, 0].map((daysAgo, k) => ({
        shopId: s.id,
        capturedAt: new Date(now - daysAgo * DAY),
        activeListingCount: 120 + i * 80 + k * 6,
        reviewCount: 2400 + i * 1500 + k * 90,
        reviewAverage: 4.7 + i * 0.05,
        reportedSalesCount: null,
        evidenceType: "verified" as const,
        isDemo: true,
      })),
    );
    const listingRows = await db
      .insert(etsyListings)
      .values(
        [0, 1, 2].map((n) => ({
          shopId: s.id,
          title: `Demo listing ${n + 1} from ${s.shopName.replace("Demo ", "")}`,
          category: s.categories[n % s.categories.length],
          tags: ["demo"],
          lastCheckedAt: new Date(now - DAY),
          isDemo: true,
        })),
      )
      .returning();
    for (const l of listingRows) {
      await db.insert(etsyListingSnapshots).values({
        listingId: l.id,
        priceCents: Math.round(1800 + r() * 2600),
        currency: "USD",
        favorites: Math.round(200 + r() * 4000),
        reviewCount: Math.round(20 + r() * 900),
        bestsellerBadge: r() > 0.6 ? true : null,
        evidenceType: "observed",
        isDemo: true,
      });
    }
  }

  // Designs, products, listings, orders, metrics
  const designRows = await db
    .insert(designs)
    .values(
      ["Tide line study", "Lighthouse at dusk", "Paddle & net", "Switchback trail", "Pine ridge sunset"].map((title, i) => ({
        opportunityId: oppRows[i % 3].id,
        title,
        concept: "Demo concept placeholder (artwork arrives in Phase 3).",
        style: ["Line art", "Vintage", "Minimal", "Retro", "Retro"][i],
        status: (["approved", "shortlisted", "approved", "generated", "approved"] as const)[i],
        isDemo: true,
      })),
    )
    .returning();

  const productSpecs = [
    { d: 0, type: "Poster", title: "Tide Line Study Poster", cost: 1150, ship: 450, price: 2900 },
    { d: 0, type: "Mug", title: "Tide Line Study Mug", cost: 780, ship: 600, price: 2200 },
    { d: 2, type: "T-shirt", title: "Paddle & Net Tee", cost: 1095, ship: 475, price: 2800 },
    { d: 4, type: "Sweatshirt", title: "Pine Ridge Sunset Sweatshirt", cost: 2150, ship: 650, price: 4400 },
    { d: 4, type: "Poster", title: "Pine Ridge Sunset Poster", cost: 1150, ship: 450, price: 2600 },
  ];
  const productRows = await db
    .insert(products)
    .values(
      productSpecs.map((p) => {
        const profit = p.price - p.cost - p.ship - Math.round(p.price * 0.095) - 25;
        return {
          designId: designRows[p.d].id,
          title: p.title,
          productType: p.type,
          productionCostCents: p.cost,
          shippingCostCents: p.ship,
          retailPriceCents: p.price,
          estGrossProfitCents: profit,
          marginPct: Math.round((profit / p.price) * 1000) / 10,
          lowMargin: profit / p.price < 0.25,
          status: "published" as const,
          isDemo: true,
        };
      }),
    )
    .returning();

  const listingRows = await db
    .insert(listings)
    .values(
      productRows.map((p, i) => ({
        productId: p.id,
        title: `${p.title} — demo listing`,
        description: "Demo listing description.",
        tags: ["demo"],
        priceCents: p.retailPriceCents,
        status: (i < 4 ? "published" : "draft") as "published" | "draft",
        publishedAt: i < 4 ? new Date(now - (60 - i * 5) * DAY) : null,
        isDemo: true,
      })),
    )
    .returning();

  const orderValues: (typeof orders.$inferInsert)[] = [];
  const metricValues: (typeof listingDailyMetrics.$inferInsert)[] = [];
  for (let d = 59; d >= 0; d--) {
    const day = new Date(now - d * DAY);
    const dayStr = day.toISOString().slice(0, 10);
    for (const [i, l] of listingRows.slice(0, 4).entries()) {
      const p = productRows[i];
      const views = Math.round(20 + r() * 60 + (60 - d) * 0.8);
      const n = r() < 0.12 + (60 - d) * 0.002 ? 1 : 0;
      metricValues.push({
        listingId: l.id,
        day: dayStr,
        views,
        favorites: Math.round(views * 0.08),
        orders: n,
        revenueCents: n * (p.retailPriceCents ?? 0),
        evidenceType: "verified",
        isDemo: true,
      });
      if (n) {
        orderValues.push({
          channel: "etsy",
          externalOrderId: `DEMO-${dayStr}-${i}`,
          listingId: l.id,
          orderedAt: day,
          revenueCents: p.retailPriceCents ?? 0,
          productionCostCents: p.productionCostCents ?? 0,
          shippingCostCents: p.shippingCostCents ?? 0,
          marketplaceFeesCents: Math.round((p.retailPriceCents ?? 0) * 0.095) + 25,
          status: "fulfilled",
          isDemo: true,
        });
      }
    }
  }
  if (orderValues.length) await db.insert(orders).values(orderValues);
  await db.insert(listingDailyMetrics).values(metricValues);

  await db.insert(approvals).values([
    {
      actionType: "publish_listing",
      title: "Publish “Pine Ridge Sunset Poster” to Etsy",
      summary: "Demo request. Etsy listing fee USD 0.20. Estimated margin 41%.",
      estimatedCostCents: 20,
      requestedByAgent: "listing-seo",
      isDemo: true,
    },
    {
      actionType: "purchase_sample",
      title: "Order a sample of “Paddle & Net Tee”",
      summary: "Demo request. Sample cost including shipping ≈ USD 15.70.",
      estimatedCostCents: 1570,
      requestedByAgent: "product-creation",
      isDemo: true,
    },
  ]);

  await db.insert(notifications).values([
    { kind: "discovery", title: "New opportunity: Coastal cottage line-art prints (84)", link: "/opportunities", isDemo: true },
    { kind: "approval", title: "2 demo actions are waiting for your approval", link: "/approvals", isDemo: true },
  ]);

  await db.insert(agentRuns).values(
    [
      ["trend-discovery", "Found 3 rising trends, 2 updated.", 0.21],
      ["etsy-market-research", "Captured 9 listings across 3 shops.", 0.0],
      ["opportunity-scoring", "Scored 6 opportunities; 3 validated.", 0.34],
    ].map(([agentId, summary, cost], i) => ({
      agentId: agentId as string,
      trigger: "schedule" as const,
      status: "succeeded" as const,
      summary: `DEMO: ${summary}`,
      attempts: 1,
      costUsd: cost as number,
      startedAt: new Date(now - (i + 1) * 2 * 3_600_000),
      finishedAt: new Date(now - (i + 1) * 2 * 3_600_000 + 45_000),
      durationMs: 45_000,
      isDemo: true,
    })),
  );
}
