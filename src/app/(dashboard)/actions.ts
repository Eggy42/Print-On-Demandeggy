"use server";

import { eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getAgent } from "@/lib/agents/registry";
import { runAgent } from "@/lib/agents/runner";
import { destroySession, requireOwner } from "@/lib/auth/session";
import { clearDemoData, seedDemoData } from "@/lib/data/demo";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { decideApproval, saveAutomationSettings } from "@/lib/governance/approvals";
import { ACTION_POLICIES, type ActionType } from "@/lib/governance/policy";

export type ActionState = { ok: boolean; message: string } | null;

export async function runAgentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireOwner();
  const agentId = String(formData.get("agentId") ?? "");
  const agent = getAgent(agentId);
  if (!agent || agent.status !== "ready") return { ok: false, message: "This agent is not available yet." };
  try {
    const outcome = await runAgent(agentId, { trigger: "manual" });
    refresh();
    if (outcome.status === "succeeded") return { ok: true, message: outcome.summary ?? "Done" };
    if (outcome.status === "skipped") return { ok: false, message: "Already running — try again shortly." };
    return { ok: false, message: outcome.error ?? "Run failed" };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Run failed" };
  }
}

export async function decideApprovalAction(formData: FormData) {
  await requireOwner();
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision") === "approved" ? "approved" : "rejected";
  const note = String(formData.get("note") ?? "").slice(0, 500) || undefined;
  await decideApproval(id, decision, note);
  refresh();
}

export async function saveAutomationAction(formData: FormData) {
  await requireOwner();
  const auto: Partial<Record<ActionType, boolean>> = {};
  for (const [key, policy] of Object.entries(ACTION_POLICIES) as [ActionType, (typeof ACTION_POLICIES)[ActionType]][]) {
    if (!policy.locked) auto[key] = formData.get(key) === "on";
  }
  await saveAutomationSettings({ auto });
  refresh();
}

export async function demoDataAction(formData: FormData) {
  await requireOwner();
  if (formData.get("op") === "seed") await seedDemoData();
  else await clearDemoData();
  refresh();
}

export async function markNotificationsReadAction() {
  await requireOwner();
  await db.update(notifications).set({ readAt: new Date() }).where(isNull(notifications.readAt));
  refresh();
}

export async function markNotificationReadAction(formData: FormData) {
  await requireOwner();
  await db.update(notifications).set({ readAt: new Date() }).where(eq(notifications.id, String(formData.get("id"))));
  refresh();
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
