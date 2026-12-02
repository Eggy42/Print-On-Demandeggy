import type { z } from "zod";
import type { AiClient } from "@/lib/ai/claude";
import type { ActionType } from "@/lib/governance/policy";

export type AgentCategory = "research" | "analysis" | "creative" | "operations" | "system";
export type LogLevel = "debug" | "info" | "warn" | "error";
export type Trigger = "manual" | "schedule" | "api" | "system";

export type AgentContext = {
  runId: string;
  agentId: string;
  trigger: Trigger;
  ai: AiClient;
  log: (level: LogLevel, message: string, data?: unknown) => Promise<void>;
  /** Research de-duplication: has this subject cooled down since we last looked? */
  cooldown: {
    isEligible: (key: string) => Promise<boolean>;
    mark: (key: string, hours: number, reason?: string) => Promise<void>;
  };
  notify: (n: { kind: "discovery" | "approval" | "report" | "alert" | "system"; title: string; body?: string; link?: string }) => Promise<void>;
  /** Queue an action for the owner's decision. Returns the approval id, or null if auto-approved by policy. */
  requestApproval: (req: {
    actionType: ActionType;
    title: string;
    summary?: string;
    payload?: Record<string, unknown>;
    estimatedCostCents?: number;
  }) => Promise<{ approvalId: string | null; autoApproved: boolean }>;
};

export type AgentResult<O> = { summary: string; output: O };

export type AgentDefinition<I = unknown, O = unknown> = {
  id: string;
  name: string;
  category: AgentCategory;
  description: string;
  /** Which build phase delivers this agent. */
  phase: number;
  /** "ready" agents can run; "planned" agents are shown on the roster but not runnable yet. */
  status: "ready" | "planned";
  /** Human-readable default cadence, e.g. "Daily" or "On demand". */
  cadence: string;
  /** Does this agent spend money (AI calls) when it runs? */
  usesPaidApis: boolean;
  inputSchema: z.ZodType<I>;
  maxAttempts?: number;
  run: (input: I, ctx: AgentContext) => Promise<AgentResult<O>>;
};

/** Errors that should not be retried (bad config, refusals, policy blocks). */
export class NonRetryableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NonRetryableError";
  }
}
