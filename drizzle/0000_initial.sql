CREATE TYPE "public"."agent_run_status" AS ENUM('queued', 'running', 'succeeded', 'failed', 'skipped', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."agent_trigger" AS ENUM('manual', 'schedule', 'api', 'system');--> statement-breakpoint
CREATE TYPE "public"."approval_status" AS ENUM('pending', 'approved', 'rejected', 'expired', 'executed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."design_status" AS ENUM('generated', 'shortlisted', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."evidence_type" AS ENUM('verified', 'observed', 'estimated', 'ai_inference');--> statement-breakpoint
CREATE TYPE "public"."listing_status" AS ENUM('draft', 'pending_approval', 'approved', 'published', 'failed', 'deactivated');--> statement-breakpoint
CREATE TYPE "public"."log_level" AS ENUM('debug', 'info', 'warn', 'error');--> statement-breakpoint
CREATE TYPE "public"."notification_kind" AS ENUM('discovery', 'approval', 'report', 'alert', 'system');--> statement-breakpoint
CREATE TYPE "public"."opportunity_class" AS ENUM('excellent', 'promising', 'needs_research', 'highly_competitive', 'declining', 'not_recommended');--> statement-breakpoint
CREATE TYPE "public"."opportunity_status" AS ENUM('new', 'validated', 'sent_to_design', 'rejected', 'archived');--> statement-breakpoint
CREATE TYPE "public"."product_status" AS ENUM('draft', 'ready', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."risk_level" AS ENUM('low', 'medium', 'high', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."trend_direction" AS ENUM('rising', 'stable', 'declining', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."trend_status" AS ENUM('watching', 'validated', 'archived');--> statement-breakpoint
CREATE TABLE "agent_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"run_id" uuid NOT NULL,
	"level" "log_level" DEFAULT 'info' NOT NULL,
	"message" text NOT NULL,
	"data" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "agent_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agent_id" text NOT NULL,
	"trigger" "agent_trigger" NOT NULL,
	"status" "agent_run_status" DEFAULT 'queued' NOT NULL,
	"input" jsonb,
	"output" jsonb,
	"summary" text,
	"error" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"cost_usd" numeric(12, 6) DEFAULT 0 NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"duration_ms" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"purpose" text NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"cache_read_tokens" integer DEFAULT 0 NOT NULL,
	"cache_write_tokens" integer DEFAULT 0 NOT NULL,
	"web_search_requests" integer DEFAULT 0 NOT NULL,
	"images_generated" integer DEFAULT 0 NOT NULL,
	"cost_usd" numeric(12, 6) DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approvals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"action_type" text NOT NULL,
	"status" "approval_status" DEFAULT 'pending' NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"estimated_cost_cents" integer,
	"requested_by_agent" text,
	"run_id" uuid,
	"decision_note" text,
	"decided_at" timestamp with time zone,
	"executed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "designs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"opportunity_id" uuid,
	"title" text NOT NULL,
	"concept" text,
	"style" text,
	"prompt" text,
	"provider" text,
	"model" text,
	"storage_key" text,
	"preview_url" text,
	"width" integer,
	"height" integer,
	"has_transparency" boolean,
	"status" "design_status" DEFAULT 'generated' NOT NULL,
	"generation_meta" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "etsy_listing_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"price_cents" integer,
	"currency" text,
	"favorites" integer,
	"views" integer,
	"review_count" integer,
	"bestseller_badge" boolean,
	"evidence_type" "evidence_type" NOT NULL,
	"raw" jsonb,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "etsy_listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"etsy_listing_id" bigint,
	"shop_id" uuid,
	"title" text NOT NULL,
	"url" text,
	"category" text,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_checked_at" timestamp with time zone,
	"is_demo" boolean DEFAULT false NOT NULL,
	CONSTRAINT "etsy_listings_etsy_listing_id_unique" UNIQUE("etsy_listing_id")
);
--> statement-breakpoint
CREATE TABLE "etsy_shop_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"active_listing_count" integer,
	"review_count" integer,
	"review_average" real,
	"reported_sales_count" integer,
	"evidence_type" "evidence_type" NOT NULL,
	"raw" jsonb,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "etsy_shops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"etsy_shop_id" bigint,
	"shop_name" text NOT NULL,
	"url" text,
	"categories" text[] DEFAULT '{}'::text[] NOT NULL,
	"notes" text,
	"monitored" boolean DEFAULT true NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_checked_at" timestamp with time zone,
	"is_demo" boolean DEFAULT false NOT NULL,
	CONSTRAINT "etsy_shops_etsy_shop_id_unique" UNIQUE("etsy_shop_id")
);
--> statement-breakpoint
CREATE TABLE "listing_daily_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"day" date NOT NULL,
	"impressions" integer,
	"views" integer,
	"clicks" integer,
	"favorites" integer,
	"orders" integer,
	"revenue_cents" integer,
	"evidence_type" "evidence_type" NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid,
	"channel" text DEFAULT 'etsy' NOT NULL,
	"external_listing_id" text,
	"title" text NOT NULL,
	"description" text,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"attributes" jsonb,
	"category" text,
	"price_cents" integer,
	"status" "listing_status" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "login_attempts" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"ip_hash" text NOT NULL,
	"success" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "notification_kind" NOT NULL,
	"title" text NOT NULL,
	"body" text,
	"link" text,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "opportunities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"trend_id" uuid,
	"niche" text,
	"audience" text,
	"product_types" text[] DEFAULT '{}'::text[] NOT NULL,
	"score" integer,
	"classification" "opportunity_class",
	"confidence" real,
	"factors" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"explanation" text,
	"missing_data" text[] DEFAULT '{}'::text[] NOT NULL,
	"ip_risk" "risk_level" DEFAULT 'unknown' NOT NULL,
	"est_margin_pct" real,
	"seasonality" text,
	"status" "opportunity_status" DEFAULT 'new' NOT NULL,
	"scored_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" text NOT NULL,
	"external_order_id" text NOT NULL,
	"listing_id" uuid,
	"ordered_at" timestamp with time zone NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"revenue_cents" integer DEFAULT 0 NOT NULL,
	"production_cost_cents" integer DEFAULT 0 NOT NULL,
	"shipping_cost_cents" integer DEFAULT 0 NOT NULL,
	"marketplace_fees_cents" integer DEFAULT 0 NOT NULL,
	"ad_cost_cents" integer DEFAULT 0 NOT NULL,
	"refund_cents" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"design_id" uuid,
	"title" text NOT NULL,
	"provider" text DEFAULT 'printify' NOT NULL,
	"provider_product_id" text,
	"product_type" text NOT NULL,
	"blueprint_id" integer,
	"print_provider_id" integer,
	"variants" jsonb,
	"production_cost_cents" integer,
	"shipping_cost_cents" integer,
	"retail_price_cents" integer,
	"est_gross_profit_cents" integer,
	"margin_pct" real,
	"low_margin" boolean DEFAULT false NOT NULL,
	"mockup_urls" text[] DEFAULT '{}'::text[] NOT NULL,
	"status" "product_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "research_cooldowns" (
	"key" text PRIMARY KEY NOT NULL,
	"agent_id" text NOT NULL,
	"last_researched_at" timestamp with time zone DEFAULT now() NOT NULL,
	"next_eligible_at" timestamp with time zone NOT NULL,
	"reason" text
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trend_observations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trend_id" uuid NOT NULL,
	"source" text NOT NULL,
	"metric" text NOT NULL,
	"value" real,
	"unit" text,
	"evidence_type" "evidence_type" NOT NULL,
	"confidence" real,
	"source_url" text,
	"notes" text,
	"raw" jsonb,
	"observed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"run_id" uuid,
	"is_demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trends" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"category" text,
	"status" "trend_status" DEFAULT 'watching' NOT NULL,
	"direction" "trend_direction" DEFAULT 'unknown' NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_observed_at" timestamp with time zone,
	"is_demo" boolean DEFAULT false NOT NULL,
	CONSTRAINT "trends_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "agent_events" ADD CONSTRAINT "agent_events_run_id_agent_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."agent_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_run_id_agent_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."agent_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_run_id_agent_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."agent_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "designs" ADD CONSTRAINT "designs_opportunity_id_opportunities_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "etsy_listing_snapshots" ADD CONSTRAINT "etsy_listing_snapshots_listing_id_etsy_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."etsy_listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "etsy_listings" ADD CONSTRAINT "etsy_listings_shop_id_etsy_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."etsy_shops"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "etsy_shop_snapshots" ADD CONSTRAINT "etsy_shop_snapshots_shop_id_etsy_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."etsy_shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_daily_metrics" ADD CONSTRAINT "listing_daily_metrics_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opportunities" ADD CONSTRAINT "opportunities_trend_id_trends_id_fk" FOREIGN KEY ("trend_id") REFERENCES "public"."trends"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_design_id_designs_id_fk" FOREIGN KEY ("design_id") REFERENCES "public"."designs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trend_observations" ADD CONSTRAINT "trend_observations_trend_id_trends_id_fk" FOREIGN KEY ("trend_id") REFERENCES "public"."trends"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trend_observations" ADD CONSTRAINT "trend_observations_run_id_agent_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."agent_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_events_run_idx" ON "agent_events" USING btree ("run_id","id");--> statement-breakpoint
CREATE INDEX "agent_runs_agent_idx" ON "agent_runs" USING btree ("agent_id","created_at");--> statement-breakpoint
CREATE INDEX "agent_runs_status_idx" ON "agent_runs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ai_usage_created_idx" ON "ai_usage" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "approvals_status_idx" ON "approvals" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "listing_snap_idx" ON "etsy_listing_snapshots" USING btree ("listing_id","captured_at");--> statement-breakpoint
CREATE INDEX "shop_snap_idx" ON "etsy_shop_snapshots" USING btree ("shop_id","captured_at");--> statement-breakpoint
CREATE UNIQUE INDEX "listing_day_idx" ON "listing_daily_metrics" USING btree ("listing_id","day");--> statement-breakpoint
CREATE INDEX "login_attempts_ip_idx" ON "login_attempts" USING btree ("ip_hash","created_at");--> statement-breakpoint
CREATE INDEX "notifications_unread_idx" ON "notifications" USING btree ("read_at","created_at");--> statement-breakpoint
CREATE INDEX "opp_score_idx" ON "opportunities" USING btree ("score");--> statement-breakpoint
CREATE UNIQUE INDEX "orders_channel_ext_idx" ON "orders" USING btree ("channel","external_order_id");--> statement-breakpoint
CREATE INDEX "orders_date_idx" ON "orders" USING btree ("ordered_at");--> statement-breakpoint
CREATE INDEX "trend_obs_trend_idx" ON "trend_observations" USING btree ("trend_id","observed_at");