import { z } from "zod";
import { AiNotConfiguredError } from "@/lib/ai/claude";
import { getEnv } from "@/lib/env";
import { NonRetryableError, type AgentDefinition } from "../types";

const Reply = z.object({
  ok: z.boolean(),
  businessTagline: z.string().describe("A one-line tagline for a print-on-demand business that researches demand before designing"),
});

/** Costs well under one cent: proves the Claude key, structured outputs and cost tracking work end to end. */
export const aiCheckAgent: AgentDefinition<Record<string, never>, z.infer<typeof Reply>> = {
  id: "ai-check",
  name: "Claude Connectivity Check",
  category: "system",
  description: "Sends one tiny structured request to Claude to confirm the API key, structured outputs and cost tracking work.",
  phase: 1,
  status: "ready",
  cadence: "On demand",
  usesPaidApis: true,
  maxAttempts: 2,
  inputSchema: z.object({}).strict() as unknown as z.ZodType<Record<string, never>>,
  async run(_input, ctx) {
    if (!getEnv().ANTHROPIC_API_KEY) throw new NonRetryableError(new AiNotConfiguredError().message);
    const res = await ctx.ai.generateStructured(
      {
        purpose: "connectivity-check",
        system: "You are a connectivity check for a business platform. Reply only with the requested fields.",
        prompt: "Set ok to true and write the tagline.",
        schema: Reply,
        effort: "low",
        maxTokens: 2000,
      },
      { runId: ctx.runId },
    );
    return {
      summary: `Claude responded via ${res.model} (est. cost USD ${res.costUsd.toFixed(4)}).`,
      output: res.data,
    };
  },
};
