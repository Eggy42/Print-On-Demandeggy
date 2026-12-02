import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getAgent } from "@/lib/agents/registry";
import { runAgent } from "@/lib/agents/runner";
import { getOwner } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";

export const maxDuration = 300;

const Body = z.object({ agentId: z.string().min(1), input: z.record(z.string(), z.unknown()).optional() });

function cronAuthorized(header: string | null): boolean {
  const secret = getEnv().CRON_SECRET;
  if (!secret || !header?.startsWith("Bearer ")) return false;
  const given = Buffer.from(header.slice(7));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Trigger an agent run. Callable by the signed-in owner, or by a scheduler
 * presenting `Authorization: Bearer <CRON_SECRET>`.
 */
export async function POST(request: Request) {
  const viaCron = cronAuthorized(request.headers.get("authorization"));
  if (!viaCron && !(await getOwner())) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Body must be { agentId, input? }" }, { status: 400 });

  const agent = getAgent(parsed.data.agentId);
  if (!agent) return Response.json({ error: "Unknown agent" }, { status: 404 });
  if (agent.status !== "ready") return Response.json({ error: `Arrives in Phase ${agent.phase}` }, { status: 409 });

  const outcome = await runAgent(agent.id, { trigger: viaCron ? "schedule" : "api", input: parsed.data.input });
  return Response.json(outcome, { status: outcome.status === "failed" ? 500 : 200 });
}
