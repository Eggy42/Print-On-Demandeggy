/**
 * Database schema (PostgreSQL via Drizzle ORM).
 *
 * Conventions
 * - Money is stored as integer cents (`*_cents`). AI costs are tiny fractions of a
 *   dollar, so they use numeric(12,6) US dollars (`cost_usd`).
 * - Every research fact carries an `evidence_type` so the UI can always show
 *   whether a number is VERIFIED (from an official API), OBSERVED (a public
 *   signal we saw), ESTIMATED (calculated by us), or an AI INFERENCE.
 * - Every business table has `is_demo`. Demo rows are always labelled in the UI
 *   and can be wiped with one command. Real data never has is_demo = true.
 */
import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();
const isDemo = () => boolean("is_demo").notNull().default(false);

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const evidenceType = pgEnum("evidence_type", ["verified", "observed", "estimated", "ai_inference"]);
export const agentTrigger = pgEnum("agent_trigger", ["manual", "schedule", "api", "system"]);
export const agentRunStatus = pgEnum("agent_run_status", [
  "queued",
  "running",
  "succeeded",
  "failed",
  "skipped",
  "cancelled",
]);
export const logLevel = pgEnum("log_level", ["debug", "info", "warn", "error"]);
export const approvalStatus = pgEnum("approval_status", [
  "pending",
  "approved",
  "rejected",
  "expired",
  "executed",
  "failed",
]);
export const notificationKind = pgEnum("notification_kind", ["discovery", "approval", "report", "alert", "system"]);
export const trendDirection = pgEnum("trend_direction", ["rising", "stable", "declining", "unknown"]);
export const trendStatus = pgEnum("trend_status", ["watching", "validated", "archived"]);
export const opportunityClass = pgEnum("opportunity_class", [
  "excellent",
  "promising",
  "needs_research",
  "highly_competitive",
  "declining",
  "not_recommended",
]);
export const opportunityStatus = pgEnum("opportunity_status", [
  "new",
  "validated",
  "sent_to_design",
  "rejected",
  "archived",
]);
export const riskLevel = pgEnum("risk_level", ["low", "medium", "high", "unknown"]);
export const designStatus = pgEnum("design_status", ["generated", "shortlisted", "approved", "rejected"]);
export const productStatus = pgEnum("product_status", ["draft", "ready", "published", "archived"]);
export const listingStatus = pgEnum("listing_status", [
  "draft",
  "pending_approval",
  "approved",
  "published",
  "failed",
  "deactivated",
]);

// ---------------------------------------------------------------------------
// Platform: agents, cost tracking, governance
// ---------------------------------------------------------------------------
export const agentRuns = pgTable(
  "agent_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agentId: text("agent_id").notNull(),
    trigger: agentTrigger("trigger").notNull(),
    status: agentRunStatus("status").notNull().default("queued"),
    input: jsonb("input").$type<Record<string, unknown>>(),
    output: jsonb("output").$type<unknown>(),
    summary: text("summary"),
    error: text("error"),
    attempts: integer("attempts").notNull().default(0),
    costUsd: numeric("cost_usd", { precision: 12, scale: 6, mode: "number" }).notNull().default(0),
    startedAt: ts("started_at"),
    finishedAt: ts("finished_at"),
    durationMs: integer("duration_ms"),
    createdAt: createdAt(),
    isDemo: isDemo(),
  },
  (t) => [index("agent_runs_agent_idx").on(t.agentId, t.createdAt), index("agent_runs_status_idx").on(t.status)],
);

export const agentEvents = pgTable(
  "agent_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => agentRuns.id, { onDelete: "cascade" }),
    level: logLevel("level").notNull().default("info"),
    message: text("message").notNull(),
    data: jsonb("data").$type<unknown>(),
    createdAt: createdAt(),
  },
  (t) => [index("agent_events_run_idx").on(t.runId, t.id)],
);

export const aiUsage = pgTable(
  "ai_usage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    runId: uuid("run_id").references(() => agentRuns.id, { onDelete: "set null" }),
    provider: text("provider").notNull(), // "anthropic" | "gemini"
    model: text("model").notNull(),
    purpose: text("purpose").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    cacheReadTokens: integer("cache_read_tokens").notNull().default(0),
    cacheWriteTokens: integer("cache_write_tokens").notNull().default(0),
    webSearchRequests: integer("web_search_requests").notNull().default(0),
    imagesGenerated: integer("images_generated").notNull().default(0),
    costUsd: numeric("cost_usd", { precision: 12, scale: 6, mode: "number" }).notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("ai_usage_created_idx").on(t.createdAt)],
);

/** Prevents agents from re-researching the same subject without a reason. */
export const researchCooldowns = pgTable("research_cooldowns", {
  key: text("key").primaryKey(),
  agentId: text("agent_id").notNull(),
  lastResearchedAt: ts("last_researched_at").notNull().defaultNow(),
  nextEligibleAt: ts("next_eligible_at").notNull(),
  reason: text("reason"),
});

export const approvals = pgTable(
  "approvals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actionType: text("action_type").notNull(),
    status: approvalStatus("status").notNull().default("pending"),
    title: text("title").notNull(),
    summary: text("summary"),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    estimatedCostCents: integer("estimated_cost_cents"),
    requestedByAgent: text("requested_by_agent"),
    runId: uuid("run_id").references(() => agentRuns.id, { onDelete: "set null" }),
    decisionNote: text("decision_note"),
    decidedAt: ts("decided_at"),
    executedAt: ts("executed_at"),
    createdAt: createdAt(),
    isDemo: isDemo(),
  },
  (t) => [index("approvals_status_idx").on(t.status, t.createdAt)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: notificationKind("kind").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    link: text("link"),
    readAt: ts("read_at"),
    createdAt: createdAt(),
    isDemo: isDemo(),
  },
  (t) => [index("notifications_unread_idx").on(t.readAt, t.createdAt)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    ipHash: text("ip_hash").notNull(),
    success: boolean("success").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("login_attempts_ip_idx").on(t.ipHash, t.createdAt)],
);

// ---------------------------------------------------------------------------
// Market intelligence (Phase 2 fills these)
// ---------------------------------------------------------------------------
export const trends = pgTable("trends", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category"),
  status: trendStatus("status").notNull().default("watching"),
  direction: trendDirection("direction").notNull().default("unknown"),
  firstSeenAt: ts("first_seen_at").notNull().defaultNow(),
  lastObservedAt: ts("last_observed_at"),
  isDemo: isDemo(),
});

export const trendObservations = pgTable(
  "trend_observations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    trendId: uuid("trend_id")
      .notNull()
      .references(() => trends.id, { onDelete: "cascade" }),
    source: text("source").notNull(), // e.g. "google_trends", "pinterest", "reddit", "etsy_api", "web_research"
    metric: text("metric").notNull(), // e.g. "search_interest_index", "active_listing_count"
    value: real("value"), // null = unavailable (never invented)
    unit: text("unit"),
    evidenceType: evidenceType("evidence_type").notNull(),
    confidence: real("confidence"), // 0..1
    sourceUrl: text("source_url"),
    notes: text("notes"),
    raw: jsonb("raw").$type<unknown>(),
    observedAt: ts("observed_at").notNull().defaultNow(),
    runId: uuid("run_id").references(() => agentRuns.id, { onDelete: "set null" }),
    isDemo: isDemo(),
  },
  (t) => [index("trend_obs_trend_idx").on(t.trendId, t.observedAt)],
);

export const etsyShops = pgTable("etsy_shops", {
  id: uuid("id").primaryKey().defaultRandom(),
  etsyShopId: bigint("etsy_shop_id", { mode: "number" }).unique(),
  shopName: text("shop_name").notNull(),
  url: text("url"),
  categories: text("categories").array().notNull().default(sql`'{}'::text[]`),
  notes: text("notes"),
  monitored: boolean("monitored").notNull().default(true),
  firstSeenAt: ts("first_seen_at").notNull().defaultNow(),
  lastCheckedAt: ts("last_checked_at"),
  isDemo: isDemo(),
});

export const etsyShopSnapshots = pgTable(
  "etsy_shop_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    shopId: uuid("shop_id")
      .notNull()
      .references(() => etsyShops.id, { onDelete: "cascade" }),
    capturedAt: ts("captured_at").notNull().defaultNow(),
    activeListingCount: integer("active_listing_count"),
    reviewCount: integer("review_count"),
    reviewAverage: real("review_average"),
    /** Only when Etsy itself reports it. Never estimated from reviews. */
    reportedSalesCount: integer("reported_sales_count"),
    evidenceType: evidenceType("evidence_type").notNull(),
    raw: jsonb("raw").$type<unknown>(),
    isDemo: isDemo(),
  },
  (t) => [index("shop_snap_idx").on(t.shopId, t.capturedAt)],
);

export const etsyListings = pgTable("etsy_listings", {
  id: uuid("id").primaryKey().defaultRandom(),
  etsyListingId: bigint("etsy_listing_id", { mode: "number" }).unique(),
  shopId: uuid("shop_id").references(() => etsyShops.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  url: text("url"),
  category: text("category"),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  firstSeenAt: ts("first_seen_at").notNull().defaultNow(),
  lastCheckedAt: ts("last_checked_at"),
  isDemo: isDemo(),
});

export const etsyListingSnapshots = pgTable(
  "etsy_listing_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => etsyListings.id, { onDelete: "cascade" }),
    capturedAt: ts("captured_at").notNull().defaultNow(),
    priceCents: integer("price_cents"),
    currency: text("currency"),
    favorites: integer("favorites"),
    views: integer("views"),
    reviewCount: integer("review_count"),
    /** null = unknown. Only set from a permitted public observation. */
    bestsellerBadge: boolean("bestseller_badge"),
    evidenceType: evidenceType("evidence_type").notNull(),
    raw: jsonb("raw").$type<unknown>(),
    isDemo: isDemo(),
  },
  (t) => [index("listing_snap_idx").on(t.listingId, t.capturedAt)],
);

export type ScoreFactor = {
  key: string;
  label: string;
  /** 0..100, or null when the underlying data is unavailable. */
  score: number | null;
  weight: number;
  evidenceType: "verified" | "observed" | "estimated" | "ai_inference" | "unavailable";
  note: string;
};

export const opportunities = pgTable(
  "opportunities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    trendId: uuid("trend_id").references(() => trends.id, { onDelete: "set null" }),
    niche: text("niche"),
    audience: text("audience"),
    productTypes: text("product_types").array().notNull().default(sql`'{}'::text[]`),
    score: integer("score"), // 0..100
    classification: opportunityClass("classification"),
    confidence: real("confidence"), // 0..1
    factors: jsonb("factors").$type<ScoreFactor[]>().notNull().default([]),
    explanation: text("explanation"),
    missingData: text("missing_data").array().notNull().default(sql`'{}'::text[]`),
    ipRisk: riskLevel("ip_risk").notNull().default("unknown"),
    estMarginPct: real("est_margin_pct"),
    seasonality: text("seasonality"),
    status: opportunityStatus("status").notNull().default("new"),
    scoredAt: ts("scored_at"),
    createdAt: createdAt(),
    isDemo: isDemo(),
  },
  (t) => [index("opp_score_idx").on(t.score)],
);

// ---------------------------------------------------------------------------
// Creative + commerce (Phases 3-5 fill these)
// ---------------------------------------------------------------------------
export const designs = pgTable("designs", {
  id: uuid("id").primaryKey().defaultRandom(),
  opportunityId: uuid("opportunity_id").references(() => opportunities.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  concept: text("concept"),
  style: text("style"),
  prompt: text("prompt"),
  provider: text("provider"),
  model: text("model"),
  storageKey: text("storage_key"),
  previewUrl: text("preview_url"),
  width: integer("width"),
  height: integer("height"),
  hasTransparency: boolean("has_transparency"),
  status: designStatus("status").notNull().default("generated"),
  generationMeta: jsonb("generation_meta").$type<unknown>(),
  createdAt: createdAt(),
  isDemo: isDemo(),
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  designId: uuid("design_id").references(() => designs.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  provider: text("provider").notNull().default("printify"),
  providerProductId: text("provider_product_id"),
  productType: text("product_type").notNull(),
  blueprintId: integer("blueprint_id"),
  printProviderId: integer("print_provider_id"),
  variants: jsonb("variants").$type<unknown>(),
  productionCostCents: integer("production_cost_cents"),
  shippingCostCents: integer("shipping_cost_cents"),
  retailPriceCents: integer("retail_price_cents"),
  estGrossProfitCents: integer("est_gross_profit_cents"),
  marginPct: real("margin_pct"),
  lowMargin: boolean("low_margin").notNull().default(false),
  mockupUrls: text("mockup_urls").array().notNull().default(sql`'{}'::text[]`),
  status: productStatus("status").notNull().default("draft"),
  createdAt: createdAt(),
  isDemo: isDemo(),
});

export const listings = pgTable("listings", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  channel: text("channel").notNull().default("etsy"),
  externalListingId: text("external_listing_id"),
  title: text("title").notNull(),
  description: text("description"),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  attributes: jsonb("attributes").$type<Record<string, unknown>>(),
  category: text("category"),
  priceCents: integer("price_cents"),
  status: listingStatus("status").notNull().default("draft"),
  publishedAt: ts("published_at"),
  createdAt: createdAt(),
  isDemo: isDemo(),
});

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    channel: text("channel").notNull(),
    externalOrderId: text("external_order_id").notNull(),
    listingId: uuid("listing_id").references(() => listings.id, { onDelete: "set null" }),
    orderedAt: ts("ordered_at").notNull(),
    quantity: integer("quantity").notNull().default(1),
    revenueCents: integer("revenue_cents").notNull().default(0),
    productionCostCents: integer("production_cost_cents").notNull().default(0),
    shippingCostCents: integer("shipping_cost_cents").notNull().default(0),
    marketplaceFeesCents: integer("marketplace_fees_cents").notNull().default(0),
    adCostCents: integer("ad_cost_cents").notNull().default(0),
    refundCents: integer("refund_cents").notNull().default(0),
    status: text("status").notNull().default("open"),
    isDemo: isDemo(),
  },
  (t) => [uniqueIndex("orders_channel_ext_idx").on(t.channel, t.externalOrderId), index("orders_date_idx").on(t.orderedAt)],
);

export const listingDailyMetrics = pgTable(
  "listing_daily_metrics",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    impressions: integer("impressions"),
    views: integer("views"),
    clicks: integer("clicks"),
    favorites: integer("favorites"),
    orders: integer("orders"),
    revenueCents: integer("revenue_cents"),
    evidenceType: evidenceType("evidence_type").notNull(),
    isDemo: isDemo(),
  },
  (t) => [uniqueIndex("listing_day_idx").on(t.listingId, t.day)],
);
