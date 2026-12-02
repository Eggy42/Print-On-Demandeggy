import { sql } from "drizzle-orm";
import { z } from "zod";
import { aiSpendTodayUsd } from "@/lib/ai/budget";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { integrationStatuses } from "@/lib/integrations/status";
import type { AgentDefinition } from "../types";

type Output = {
  database: { ok: boolean; latencyMs: number; migrationsApplied: number | null };
  integrations: { id: string; configured: boolean }[];
  aiBudget: { spentTodayUsd: number; limitUsd: number };
};

/** Free, no external calls: verifies the platform itself is healthy. */
export const systemCheckAgent: AgentDefinition<Record<string, never>, Output> = {
  id: "system-check",
  name: "System Health Check",
  category: "system",
  description: "Checks the database, configured integrations and today's AI budget. Makes no paid API calls.",
  phase: 1,
  status: "ready",
  cadence: "Daily",
  usesPaidApis: false,
  maxAttempts: 2,
  inputSchema: z.object({}).strict() as unknown as z.ZodType<Record<string, never>>,
  async run(_input, ctx) {
    const t0 = Date.now();
    await db.execute(sql`select 1`);
    const latencyMs = Date.now() - t0;

    let migrationsApplied: number | null = null;
    try {
      const rows = await db.execute<{ n: number }>(sql`select count(*)::int as n from drizzle.__drizzle_migrations`);
      migrationsApplied = rows[0]?.n ?? null;
    } catch {
      await ctx.log("warn", "Could not read migration history table");
    }

    const integrations = integrationStatuses().map((i) => ({ id: i.id, configured: i.configured }));
    const connected = integrations.filter((i) => i.configured).length;
    const spent = await aiSpendTodayUsd();
    const limit = getEnv().DAILY_AI_BUDGET_USD;

    await ctx.log("info", "Database reachable", { latencyMs, migrationsApplied });
    await ctx.log("info", `${connected} of ${integrations.length} integrations configured`, integrations);

    return {
      summary: `Database OK (${latencyMs} ms). ${connected}/${integrations.length} integrations connected. AI spend today USD ${spent.toFixed(2)} of ${limit.toFixed(2)}.`,
      output: {
        database: { ok: true, latencyMs, migrationsApplied },
        integrations,
        aiBudget: { spentTodayUsd: spent, limitUsd: limit },
      },
    };
  },
};
