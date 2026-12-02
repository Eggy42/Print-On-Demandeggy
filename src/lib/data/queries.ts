import "server-only";
import { and, asc, count, desc, eq, gte, inArray, isNull, sql, sum } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  agentEvents,
  agentRuns,
  aiUsage,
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
} from "@/lib/db/schema";

const DAY = 86_400_000;
const profitExpr = sql<number>`coalesce(sum(${orders.revenueCents} - ${orders.productionCostCents} - ${orders.shippingCostCents} - ${orders.marketplaceFeesCents} - ${orders.adCostCents} - ${orders.refundCents}), 0)::int`;

export async function getOverview() {
  const since = new Date(Date.now() - 30 * DAY);
  const [[prod], [pub], [ord], [pending], topOpps, latestTrends, recentRuns, pendingApprovals, topProducts] = await Promise.all([
    db.select({ n: count(), demo: sql<boolean>`bool_or(${products.isDemo})` }).from(products),
    db
      .select({ n: count(), demo: sql<boolean>`bool_or(${listings.isDemo})` })
      .from(listings)
      .where(eq(listings.status, "published")),
    db
      .select({
        n: count(),
        revenue: sql<number>`coalesce(sum(${orders.revenueCents}),0)::int`,
        profit: profitExpr,
        demo: sql<boolean>`bool_or(${orders.isDemo})`,
      })
      .from(orders)
      .where(gte(orders.orderedAt, since)),
    db.select({ n: count() }).from(approvals).where(eq(approvals.status, "pending")),
    db.select().from(opportunities).orderBy(sql`${opportunities.score} desc nulls last`).limit(5),
    db.select().from(trends).orderBy(desc(trends.firstSeenAt)).limit(5),
    db.select().from(agentRuns).orderBy(desc(agentRuns.createdAt)).limit(6),
    db.select().from(approvals).where(eq(approvals.status, "pending")).orderBy(desc(approvals.createdAt)).limit(4),
    getTopProducts(5),
  ]);
  const series = await getTrendSeries(latestTrends.map((t) => t.id));
  return {
    stats: {
      products: prod.n,
      productsDemo: Boolean(prod.demo),
      published: pub.n,
      publishedDemo: Boolean(pub.demo),
      orders30: ord.n,
      revenue30: ord.revenue,
      profit30: ord.profit,
      ordersDemo: Boolean(ord.demo),
      pending: pending.n,
    },
    topOpps,
    latestTrends: latestTrends.map((t) => ({ ...t, series: series.get(t.id) ?? [] })),
    recentRuns,
    pendingApprovals,
    topProducts,
  };
}

async function getTrendSeries(trendIds: string[]) {
  const map = new Map<string, number[]>();
  if (!trendIds.length) return map;
  const rows = await db
    .select({ trendId: trendObservations.trendId, value: trendObservations.value })
    .from(trendObservations)
    .where(and(inArray(trendObservations.trendId, trendIds), eq(trendObservations.metric, "search_interest_index")))
    .orderBy(asc(trendObservations.observedAt));
  for (const r of rows) {
    if (r.value == null) continue;
    map.set(r.trendId, [...(map.get(r.trendId) ?? []), r.value]);
  }
  return map;
}

export async function getTrends() {
  const rows = await db.select().from(trends).where(sql`${trends.status} <> 'archived'`).orderBy(desc(trends.firstSeenAt));
  const ids = rows.map((r) => r.id);
  const [series, latestObs, opps] = await Promise.all([
    getTrendSeries(ids),
    ids.length
      ? db
          .selectDistinctOn([trendObservations.trendId, trendObservations.metric])
          .from(trendObservations)
          .where(inArray(trendObservations.trendId, ids))
          .orderBy(trendObservations.trendId, trendObservations.metric, desc(trendObservations.observedAt))
      : Promise.resolve([]),
    ids.length
      ? db.select().from(opportunities).where(inArray(opportunities.trendId, ids)).orderBy(sql`${opportunities.score} desc nulls last`)
      : Promise.resolve([]),
  ]);
  return rows.map((t) => {
    const obs = latestObs.filter((o) => o.trendId === t.id);
    return {
      ...t,
      series: series.get(t.id) ?? [],
      demand: obs.find((o) => o.metric === "search_interest_index") ?? null,
      competition: obs.find((o) => o.metric === "competing_listings") ?? null,
      sources: [...new Set(obs.map((o) => o.source))],
      opportunity: opps.find((o) => o.trendId === t.id) ?? null,
    };
  });
}

export type OppSort = "score" | "growth" | "competition" | "profit" | "seasonal";

function factorScore(o: typeof opportunities.$inferSelect, key: string) {
  return o.factors.find((f) => f.key === key)?.score ?? -1;
}

export async function getOpportunities(sort: OppSort) {
  const rows = await db.select().from(opportunities).where(sql`${opportunities.status} <> 'archived'`);
  const by: Record<OppSort, (o: (typeof rows)[number]) => number> = {
    score: (o) => o.score ?? -1,
    growth: (o) => factorScore(o, "growth"),
    competition: (o) => factorScore(o, "saturation"), // higher = less saturated
    profit: (o) => o.estMarginPct ?? -1,
    seasonal: (o) => factorScore(o, "seasonality"),
  };
  return rows.sort((a, b) => by[sort](b) - by[sort](a));
}

export async function getOpportunity(id: string) {
  const [opp] = await db.select().from(opportunities).where(eq(opportunities.id, id));
  if (!opp) return null;
  const [trend] = opp.trendId ? await db.select().from(trends).where(eq(trends.id, opp.trendId)) : [];
  const obs = trend
    ? await db.select().from(trendObservations).where(eq(trendObservations.trendId, trend.id)).orderBy(desc(trendObservations.observedAt)).limit(20)
    : [];
  return { opp, trend: trend ?? null, observations: obs };
}

export async function getShops() {
  const shops = await db.select().from(etsyShops).orderBy(asc(etsyShops.shopName));
  const ids = shops.map((s) => s.id);
  if (!ids.length) return [];
  const [snaps, listingRows] = await Promise.all([
    db.select().from(etsyShopSnapshots).where(inArray(etsyShopSnapshots.shopId, ids)).orderBy(asc(etsyShopSnapshots.capturedAt)),
    db.select().from(etsyListings).where(inArray(etsyListings.shopId, ids)),
  ]);
  const lIds = listingRows.map((l) => l.id);
  const lSnaps = lIds.length
    ? await db
        .selectDistinctOn([etsyListingSnapshots.listingId])
        .from(etsyListingSnapshots)
        .where(inArray(etsyListingSnapshots.listingId, lIds))
        .orderBy(etsyListingSnapshots.listingId, desc(etsyListingSnapshots.capturedAt))
    : [];
  return shops.map((s) => {
    const history = snaps.filter((x) => x.shopId === s.id);
    return {
      ...s,
      latest: history.at(-1) ?? null,
      first: history[0] ?? null,
      snapshots: history.length,
      listings: listingRows
        .filter((l) => l.shopId === s.id)
        .map((l) => ({ ...l, snap: lSnaps.find((x) => x.listingId === l.id) ?? null })),
    };
  });
}

export async function getDesigns() {
  return db
    .select({ design: designs, opportunityTitle: opportunities.title })
    .from(designs)
    .leftJoin(opportunities, eq(designs.opportunityId, opportunities.id))
    .orderBy(desc(designs.createdAt));
}

export async function getStore() {
  const [listingRows, productRows, recentOrders] = await Promise.all([
    db
      .select({ listing: listings, productType: products.productType })
      .from(listings)
      .leftJoin(products, eq(listings.productId, products.id))
      .orderBy(desc(listings.createdAt)),
    db.select().from(products).orderBy(desc(products.createdAt)),
    db
      .select({ order: orders, title: listings.title })
      .from(orders)
      .leftJoin(listings, eq(orders.listingId, listings.id))
      .orderBy(desc(orders.orderedAt))
      .limit(15),
  ]);
  return { listings: listingRows, products: productRows, orders: recentOrders };
}

export async function getTopProducts(limit = 10) {
  return db
    .select({
      listingId: listings.id,
      title: listings.title,
      productType: products.productType,
      orders: sql<number>`count(${orders.id})::int`,
      revenue: sql<number>`coalesce(sum(${orders.revenueCents}),0)::int`,
      profit: profitExpr,
      demo: sql<boolean>`bool_or(${orders.isDemo})`,
    })
    .from(orders)
    .innerJoin(listings, eq(orders.listingId, listings.id))
    .leftJoin(products, eq(listings.productId, products.id))
    .groupBy(listings.id, listings.title, products.productType)
    .orderBy(sql`coalesce(sum(${orders.revenueCents}),0) desc`)
    .limit(limit);
}

export async function getAnalytics() {
  const since = new Date(Date.now() - 60 * DAY);
  const [daily, byType, conversion, topProducts, [demo]] = await Promise.all([
    db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${orders.orderedAt}), 'YYYY-MM-DD')`,
        revenue: sql<number>`coalesce(sum(${orders.revenueCents}),0)::int`,
        profit: profitExpr,
      })
      .from(orders)
      .where(gte(orders.orderedAt, since))
      .groupBy(sql`1`)
      .orderBy(sql`1`),
    db
      .select({
        type: sql<string>`coalesce(${products.productType}, 'Unknown')`,
        revenue: sql<number>`coalesce(sum(${orders.revenueCents}),0)::int`,
        units: sql<number>`coalesce(sum(${orders.quantity}),0)::int`,
      })
      .from(orders)
      .leftJoin(listings, eq(orders.listingId, listings.id))
      .leftJoin(products, eq(listings.productId, products.id))
      .groupBy(sql`1`)
      .orderBy(sql`2 desc`),
    db
      .select({
        week: sql<string>`to_char(date_trunc('week', ${listingDailyMetrics.day}::date), 'YYYY-MM-DD')`,
        views: sql<number>`coalesce(sum(${listingDailyMetrics.views}),0)::int`,
        orders: sql<number>`coalesce(sum(${listingDailyMetrics.orders}),0)::int`,
      })
      .from(listingDailyMetrics)
      .where(gte(listingDailyMetrics.day, since.toISOString().slice(0, 10)))
      .groupBy(sql`1`)
      .orderBy(sql`1`),
    getTopProducts(8),
    db.select({ demo: sql<boolean>`bool_or(${orders.isDemo})` }).from(orders),
  ]);

  // Fill missing days with zero so the time axis is honest.
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const days: { day: string; revenue: number; profit: number }[] = [];
  for (let i = 59; i >= 0; i--) {
    const key = new Date(Date.now() - i * DAY).toISOString().slice(0, 10);
    const d = byDay.get(key);
    days.push({ day: key, revenue: (d?.revenue ?? 0) / 100, profit: (d?.profit ?? 0) / 100 });
  }
  return {
    days,
    byType: byType.map((t) => ({ ...t, revenue: t.revenue / 100 })),
    conversion: conversion.map((c) => ({ ...c, rate: c.views ? (c.orders / c.views) * 100 : 0 })),
    topProducts,
    hasData: daily.length > 0,
    isDemo: Boolean(demo?.demo),
  };
}

export async function getAgentActivity() {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const [lastRuns, recent, [spendToday], [spend30], byPurpose] = await Promise.all([
    db.selectDistinctOn([agentRuns.agentId]).from(agentRuns).orderBy(agentRuns.agentId, desc(agentRuns.createdAt)),
    db.select().from(agentRuns).orderBy(desc(agentRuns.createdAt)).limit(25),
    db.select({ total: sum(aiUsage.costUsd) }).from(aiUsage).where(gte(aiUsage.createdAt, today)),
    db.select({ total: sum(aiUsage.costUsd), calls: count() }).from(aiUsage).where(gte(aiUsage.createdAt, new Date(Date.now() - 30 * DAY))),
    db
      .select({ provider: aiUsage.provider, model: aiUsage.model, total: sum(aiUsage.costUsd), calls: count() })
      .from(aiUsage)
      .where(gte(aiUsage.createdAt, new Date(Date.now() - 30 * DAY)))
      .groupBy(aiUsage.provider, aiUsage.model),
  ]);
  return {
    lastRuns: new Map(lastRuns.map((r) => [r.agentId, r])),
    recent,
    spendToday: Number(spendToday?.total ?? 0),
    spend30: Number(spend30?.total ?? 0),
    calls30: spend30?.calls ?? 0,
    byModel: byPurpose.map((b) => ({ ...b, total: Number(b.total ?? 0) })),
  };
}

export async function getRun(id: string) {
  const [run] = await db.select().from(agentRuns).where(eq(agentRuns.id, id));
  if (!run) return null;
  const [events, usage] = await Promise.all([
    db.select().from(agentEvents).where(eq(agentEvents.runId, id)).orderBy(asc(agentEvents.id)),
    db.select().from(aiUsage).where(eq(aiUsage.runId, id)).orderBy(asc(aiUsage.createdAt)),
  ]);
  return { run, events, usage };
}

export async function getApprovals() {
  const [pending, history] = await Promise.all([
    db.select().from(approvals).where(eq(approvals.status, "pending")).orderBy(desc(approvals.createdAt)),
    db.select().from(approvals).where(sql`${approvals.status} <> 'pending'`).orderBy(desc(approvals.decidedAt)).limit(30),
  ]);
  return { pending, history };
}

export async function getNotifications() {
  const [rows, [unread]] = await Promise.all([
    db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(100),
    db.select({ n: count() }).from(notifications).where(isNull(notifications.readAt)),
  ]);
  return { rows, unread: unread?.n ?? 0 };
}
