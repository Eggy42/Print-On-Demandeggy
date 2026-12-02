import { and, eq, gt } from "drizzle-orm";
import { createClaudeClient, isRetryableAiError, type AiClient } from "@/lib/ai/claude";
import { BudgetExceededError } from "@/lib/ai/budget";
import { db } from "@/lib/db";
import { agentEvents, agentRuns, notifications, researchCooldowns } from "@/lib/db/schema";
import { requestApproval } from "@/lib/governance/approvals";
import { getAgent } from "./registry";
import { NonRetryableError, type AgentContext, type AgentDefinition, type Trigger } from "./types";

/** A run older than this that is still "running" is assumed dead and no longer blocks new runs. */
const STALE_LOCK_MS = 30 * 60_000;

export type RunOptions = {
  trigger: Trigger;
  input?: unknown;
  /** Injected in tests; defaults to the real Claude client. */
  ai?: AiClient;
  /** Base delay between retries (ms). Tests pass 0. */
  retryBaseDelayMs?: number;
};

export type RunOutcome = {
  runId: string;
  status: "succeeded" | "failed" | "skipped";
  summary: string | null;
  error: string | null;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function isRetryable(err: unknown) {
  if (err instanceof NonRetryableError || err instanceof BudgetExceededError) return false;
  return isRetryableAiError(err) || (err instanceof Error && /ECONNRESET|ETIMEDOUT|fetch failed/i.test(err.message));
}

export async function runAgent(agentId: string, opts: RunOptions): Promise<RunOutcome> {
  const agent = getAgent(agentId);
  if (!agent) throw new Error(`Unknown agent: ${agentId}`);
  return runAgentDefinition(agent, opts);
}

/** Runs a specific agent definition (used directly by tests). */
export async function runAgentDefinition(agent: AgentDefinition, opts: RunOptions): Promise<RunOutcome> {
  const agentId = agent.id;
  if (agent.status !== "ready") throw new Error(`${agent.name} is planned for Phase ${agent.phase} and cannot run yet.`);

  const parsedInput = agent.inputSchema.safeParse(opts.input ?? {});
  if (!parsedInput.success) throw new Error(`Invalid input for ${agent.name}: ${parsedInput.error.message}`);

  // Concurrency guard: one live run per agent.
  const live = await db
    .select({ id: agentRuns.id })
    .from(agentRuns)
    .where(
      and(
        eq(agentRuns.agentId, agentId),
        eq(agentRuns.status, "running"),
        gt(agentRuns.startedAt, new Date(Date.now() - STALE_LOCK_MS)),
      ),
    )
    .limit(1);

  const [run] = await db
    .insert(agentRuns)
    .values({
      agentId,
      trigger: opts.trigger,
      status: live.length ? "skipped" : "running",
      input: (parsedInput.data ?? {}) as Record<string, unknown>,
      startedAt: new Date(),
      summary: live.length ? "Skipped: another run of this agent is still in progress." : null,
      finishedAt: live.length ? new Date() : null,
    })
    .returning({ id: agentRuns.id });

  if (live.length) return { runId: run.id, status: "skipped", summary: "Another run is in progress.", error: null };

  const startedAt = Date.now();
  const log: AgentContext["log"] = async (level, message, data) => {
    await db.insert(agentEvents).values({ runId: run.id, level, message, data: data ?? null });
  };

  const ctx: AgentContext = {
    runId: run.id,
    agentId,
    trigger: opts.trigger,
    ai: opts.ai ?? createClaudeClient(),
    log,
    cooldown: {
      async isEligible(key) {
        const [row] = await db.select().from(researchCooldowns).where(eq(researchCooldowns.key, key));
        return !row || row.nextEligibleAt.getTime() <= Date.now();
      },
      async mark(key, hours, reason) {
        const nextEligibleAt = new Date(Date.now() + hours * 3_600_000);
        await db
          .insert(researchCooldowns)
          .values({ key, agentId, nextEligibleAt, reason })
          .onConflictDoUpdate({
            target: researchCooldowns.key,
            set: { lastResearchedAt: new Date(), nextEligibleAt, reason, agentId },
          });
      },
    },
    async notify(n) {
      await db.insert(notifications).values(n);
    },
    requestApproval: (req) => requestApproval({ ...req, requestedByAgent: agentId, runId: run.id }),
  };

  const maxAttempts = agent.maxAttempts ?? 3;
  const baseDelay = opts.retryBaseDelayMs ?? 2000;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    await db.update(agentRuns).set({ attempts: attempt }).where(eq(agentRuns.id, run.id));
    try {
      await log("info", attempt === 1 ? `${agent.name} started` : `Retry attempt ${attempt} of ${maxAttempts}`);
      const result = await agent.run(parsedInput.data, ctx);
      await db
        .update(agentRuns)
        .set({
          status: "succeeded",
          summary: result.summary,
          output: result.output ?? null,
          finishedAt: new Date(),
          durationMs: Date.now() - startedAt,
        })
        .where(eq(agentRuns.id, run.id));
      await log("info", `Finished: ${result.summary}`);
      return { runId: run.id, status: "succeeded", summary: result.summary, error: null };
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const retry = attempt < maxAttempts && isRetryable(err);
      await log(retry ? "warn" : "error", message);
      if (!retry) break;
      await sleep(baseDelay * 2 ** (attempt - 1));
    }
  }

  const error = lastError instanceof Error ? lastError.message : String(lastError);
  await db
    .update(agentRuns)
    .set({ status: "failed", error, finishedAt: new Date(), durationMs: Date.now() - startedAt })
    .where(eq(agentRuns.id, run.id));
  await db.insert(notifications).values({
    kind: "alert",
    title: `${agent.name} failed`,
    body: error,
    link: `/agents/runs/${run.id}`,
  });
  return { runId: run.id, status: "failed", summary: null, error };
}
