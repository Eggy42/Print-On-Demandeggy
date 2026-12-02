import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { eq, sql } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/lib/db";
import { agentRuns, aiUsage } from "@/lib/db/schema";
import { getEnv } from "@/lib/env";
import { assertWithinBudget } from "./budget";
import { estimateClaudeCostUsd } from "./pricing";

/**
 * The single doorway every agent uses to talk to Claude.
 *
 * - Structured outputs: every response is validated against a Zod schema, so
 *   agents never act on free-form text.
 * - Cost tracking: token usage is recorded in `ai_usage` and added to the run.
 * - Budget guard: refuses to call the API once the daily budget is spent.
 * - Refusal fallback: server-side `fallbacks: "default"` re-runs a declined
 *   request on Anthropic's recommended fallback model.
 */
export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export type StructuredRequest<T> = {
  purpose: string;
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  effort?: Effort;
  maxTokens?: number;
  /** Let Claude search the public web (billed per search). */
  webSearch?: { maxUses: number; allowedDomains?: string[]; blockedDomains?: string[] };
};

export type StructuredResult<T> = { data: T; model: string; costUsd: number };

export interface AiClient {
  generateStructured<T>(req: StructuredRequest<T>, opts?: { runId?: string }): Promise<StructuredResult<T>>;
}

export class AiNotConfiguredError extends Error {
  constructor() {
    super("ANTHROPIC_API_KEY is not set. Add it in your environment settings (see docs/SETUP.md).");
    this.name = "AiNotConfiguredError";
  }
}

export class AiRefusalError extends Error {
  constructor(category: string | null | undefined) {
    super(`Claude declined this request${category ? ` (category: ${category})` : ""}.`);
    this.name = "AiRefusalError";
  }
}

export class AiOutputError extends Error {
  constructor(reason: string) {
    super(`Claude did not return valid structured output: ${reason}`);
    this.name = "AiOutputError";
  }
}

const MAX_PAUSE_CONTINUATIONS = 3;

export async function recordUsage(entry: {
  runId?: string;
  provider: string;
  model: string;
  purpose: string;
  inputTokens?: number;
  outputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  webSearchRequests?: number;
  imagesGenerated?: number;
  costUsd: number;
}) {
  await db.insert(aiUsage).values({ ...entry, runId: entry.runId ?? null });
  if (entry.runId) {
    await db
      .update(agentRuns)
      .set({ costUsd: sql`${agentRuns.costUsd} + ${entry.costUsd}` })
      .where(eq(agentRuns.id, entry.runId));
  }
}

export function createClaudeClient(): AiClient {
  const env = getEnv();

  return {
    async generateStructured<T>(req: StructuredRequest<T>, opts?: { runId?: string }) {
      if (!env.ANTHROPIC_API_KEY) throw new AiNotConfiguredError();
      await assertWithinBudget(env.DAILY_AI_BUDGET_USD);

      const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 3 });
      const model = env.CLAUDE_MODEL;
      const tools: Anthropic.Beta.BetaToolUnion[] = req.webSearch
        ? [
            {
              type: "web_search_20260209",
              name: "web_search",
              max_uses: req.webSearch.maxUses,
              ...(req.webSearch.allowedDomains ? { allowed_domains: req.webSearch.allowedDomains } : {}),
              ...(req.webSearch.blockedDomains ? { blocked_domains: req.webSearch.blockedDomains } : {}),
            },
          ]
        : [];

      const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: req.prompt }];
      let totalCost = 0;

      for (let turn = 0; turn <= MAX_PAUSE_CONTINUATIONS; turn++) {
        const response = await client.beta.messages.parse({
          model,
          max_tokens: req.maxTokens ?? 16000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: req.system,
          messages,
          ...(tools.length ? { tools } : {}),
          output_config: { effort: req.effort ?? "medium", format: betaZodOutputFormat(req.schema) },
        });

        const u = response.usage;
        const costUsd = estimateClaudeCostUsd(response.model, {
          inputTokens: u.input_tokens,
          outputTokens: u.output_tokens,
          cacheReadTokens: u.cache_read_input_tokens ?? 0,
          cacheWriteTokens: u.cache_creation_input_tokens ?? 0,
          webSearchRequests: u.server_tool_use?.web_search_requests ?? 0,
        });
        totalCost += costUsd;
        await recordUsage({
          runId: opts?.runId,
          provider: "anthropic",
          model: response.model,
          purpose: req.purpose,
          inputTokens: u.input_tokens,
          outputTokens: u.output_tokens,
          cacheReadTokens: u.cache_read_input_tokens ?? 0,
          cacheWriteTokens: u.cache_creation_input_tokens ?? 0,
          webSearchRequests: u.server_tool_use?.web_search_requests ?? 0,
          costUsd,
        });

        if (response.stop_reason === "refusal") throw new AiRefusalError(response.stop_details?.category);
        if (response.stop_reason === "pause_turn") {
          // A long server-tool turn (e.g. web search) paused; continue it.
          messages.push({ role: "assistant", content: response.content });
          continue;
        }
        if (response.stop_reason === "max_tokens") throw new AiOutputError("response hit max_tokens");
        if (response.parsed_output == null) throw new AiOutputError("no parsable output");
        return { data: response.parsed_output as T, model: response.model, costUsd: totalCost };
      }
      throw new AiOutputError("too many paused turns");
    },
  };
}

/** Errors worth retrying at the agent-run level (the SDK already retries HTTP-level failures). */
export function isRetryableAiError(err: unknown): boolean {
  return (
    err instanceof Anthropic.RateLimitError ||
    err instanceof Anthropic.InternalServerError ||
    err instanceof Anthropic.APIConnectionError ||
    err instanceof AiOutputError
  );
}
