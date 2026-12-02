import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AGENTS } from "@/lib/agents/registry";
import { runAgent, runAgentDefinition } from "@/lib/agents/runner";
import { NonRetryableError, type AgentDefinition } from "@/lib/agents/types";
import { AiOutputError, recordUsage, type AiClient } from "@/lib/ai/claude";
import { assertWithinBudget, BudgetExceededError } from "@/lib/ai/budget";
import { estimateClaudeCostUsd } from "@/lib/ai/pricing";
import { db } from "@/lib/db";
import { agentEvents, agentRuns, aiUsage, notifications } from "@/lib/db/schema";

const fakeAi: AiClient = {
  async generateStructured(req, opts) {
    await recordUsage({ runId: opts?.runId, provider: "anthropic", model: "fake", purpose: req.purpose, costUsd: 0.0123 });
    return { data: req.schema.parse({ ok: true }), model: "fake", costUsd: 0.0123 };
  },
};

function testAgent(run: AgentDefinition["run"], extra: Partial<AgentDefinition> = {}): AgentDefinition {
  return {
    id: "test-agent",
    name: "Test Agent",
    category: "system",
    description: "test",
    phase: 1,
    status: "ready",
    cadence: "On demand",
    usesPaidApis: false,
    inputSchema: z.object({}).passthrough(),
    run,
    ...extra,
  };
}

const opts = { trigger: "manual" as const, ai: fakeAi, retryBaseDelayMs: 0 };

describe("agent runner", () => {
  it("records a successful run with its log, output and AI cost", async () => {
    const agent = testAgent(async (_i, ctx) => {
      const res = await ctx.ai.generateStructured({ purpose: "t", system: "", prompt: "", schema: z.object({ ok: z.boolean() }) }, { runId: ctx.runId });
      await ctx.log("info", "did work");
      return { summary: "all good", output: res.data };
    });
    const out = await runAgentDefinition(agent, opts);
    expect(out.status).toBe("succeeded");
    const [run] = await db.select().from(agentRuns).where(eq(agentRuns.id, out.runId));
    expect(run.summary).toBe("all good");
    expect(run.output).toEqual({ ok: true });
    expect(run.costUsd).toBeCloseTo(0.0123);
    expect(run.durationMs).not.toBeNull();
    const events = await db.select().from(agentEvents).where(eq(agentEvents.runId, out.runId));
    expect(events.map((e) => e.message)).toContain("did work");
    expect(await db.select().from(aiUsage)).toHaveLength(1);
  });

  it("retries transient failures and then succeeds", async () => {
    let calls = 0;
    const agent = testAgent(async () => {
      calls++;
      if (calls < 3) throw new AiOutputError("flaky");
      return { summary: "ok", output: null };
    });
    const out = await runAgentDefinition(agent, opts);
    expect(out.status).toBe("succeeded");
    expect(calls).toBe(3);
    const [run] = await db.select().from(agentRuns).where(eq(agentRuns.id, out.runId));
    expect(run.attempts).toBe(3);
  });

  it("does not retry configuration errors, marks the run failed and raises an alert", async () => {
    let calls = 0;
    const agent = testAgent(async () => {
      calls++;
      throw new NonRetryableError("missing key");
    });
    const out = await runAgentDefinition(agent, opts);
    expect(out).toMatchObject({ status: "failed", error: "missing key" });
    expect(calls).toBe(1);
    const alerts = await db.select().from(notifications);
    expect(alerts[0]).toMatchObject({ kind: "alert", title: "Test Agent failed" });
  });

  it("skips a run while another run of the same agent is live", async () => {
    await db.insert(agentRuns).values({ agentId: "test-agent", trigger: "schedule", status: "running", startedAt: new Date() });
    const out = await runAgentDefinition(testAgent(async () => ({ summary: "x", output: null })), opts);
    expect(out.status).toBe("skipped");
  });

  it("ignores a stale 'running' lock older than 30 minutes", async () => {
    await db.insert(agentRuns).values({ agentId: "test-agent", trigger: "schedule", status: "running", startedAt: new Date(Date.now() - 3_600_000) });
    const out = await runAgentDefinition(testAgent(async () => ({ summary: "x", output: null })), opts);
    expect(out.status).toBe("succeeded");
  });

  it("supports research cooldowns so the same subject isn't re-researched", async () => {
    const seen: boolean[] = [];
    const agent = testAgent(async (_i, ctx) => {
      seen.push(await ctx.cooldown.isEligible("trend:pickleball"));
      await ctx.cooldown.mark("trend:pickleball", 24, "researched");
      return { summary: "x", output: null };
    });
    await runAgentDefinition(agent, opts);
    await runAgentDefinition(agent, opts);
    expect(seen).toEqual([true, false]);
  });

  it("refuses to run planned agents and validates input", async () => {
    await expect(runAgent("trend-discovery", opts)).rejects.toThrow(/Phase 2/);
    await expect(runAgent("does-not-exist", opts)).rejects.toThrow(/Unknown agent/);
    const strict = testAgent(async () => ({ summary: "x", output: null }), { inputSchema: z.object({ n: z.number() }) });
    await expect(runAgentDefinition(strict, { ...opts, input: { n: "x" } })).rejects.toThrow(/Invalid input/);
  });

  it("runs the built-in system health check against the real database", async () => {
    const out = await runAgent("system-check", opts);
    expect(out.status).toBe("succeeded");
    expect(out.summary).toMatch(/Database OK/);
  });

  it("has unique agent ids", () => {
    expect(new Set(AGENTS.map((a) => a.id)).size).toBe(AGENTS.length);
  });
});

describe("AI cost controls", () => {
  it("estimates Claude cost from tokens and web searches", () => {
    // 1M input @ $4 + 100k output @ $20 + 10 searches @ $0.01 = 4 + 2 + 0.1
    expect(
      estimateClaudeCostUsd("claude-opus-5-5", { inputTokens: 1_000_000, outputTokens: 100_000, cacheReadTokens: 0, cacheWriteTokens: 0, webSearchRequests: 10 }),
    ).toBeCloseTo(6.1);
  });

  it("prices unknown models conservatively (never as free)", () => {
    expect(estimateClaudeCostUsd("mystery-model", { inputTokens: 1_000_000, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, webSearchRequests: 0 })).toBeGreaterThanOrEqual(4);
  });

  it("blocks AI calls once the daily budget is spent", async () => {
    await assertWithinBudget(1); // nothing spent yet
    await recordUsage({ provider: "anthropic", model: "x", purpose: "t", costUsd: 1.5 });
    await expect(assertWithinBudget(1)).rejects.toBeInstanceOf(BudgetExceededError);
  });

  it("the Claude connectivity check fails cleanly (no retries) without an API key", async () => {
    const out = await runAgent("ai-check", { trigger: "manual", retryBaseDelayMs: 0 });
    expect(out.status).toBe("failed");
    expect(out.error).toMatch(/ANTHROPIC_API_KEY/);
    const [run] = await db.select().from(agentRuns).where(eq(agentRuns.id, out.runId));
    expect(run.attempts).toBe(1);
  });
});
