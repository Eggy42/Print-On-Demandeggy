import { gte, sum } from "drizzle-orm";
import { db } from "@/lib/db";
import { aiUsage } from "@/lib/db/schema";

export class BudgetExceededError extends Error {
  constructor(spent: number, limit: number) {
    super(
      `Daily AI budget reached (USD ${spent.toFixed(2)} of ${limit.toFixed(2)}). ` +
        "Raise DAILY_AI_BUDGET_USD or wait until tomorrow (UTC).",
    );
    this.name = "BudgetExceededError";
  }
}

export function startOfUtcDay(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function aiSpendTodayUsd(): Promise<number> {
  const [row] = await db
    .select({ total: sum(aiUsage.costUsd) })
    .from(aiUsage)
    .where(gte(aiUsage.createdAt, startOfUtcDay()));
  return Number(row?.total ?? 0);
}

export async function assertWithinBudget(limitUsd: number) {
  const spent = await aiSpendTodayUsd();
  if (spent >= limitUsd) throw new BudgetExceededError(spent, limitUsd);
}
