import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { approvals, notifications, settings } from "@/lib/db/schema";
import { isAutoApproved, type ActionType, type AutomationSettings } from "./policy";

export const AUTOMATION_SETTINGS_KEY = "automation";

export async function getAutomationSettings(): Promise<AutomationSettings> {
  const [row] = await db.select().from(settings).where(eq(settings.key, AUTOMATION_SETTINGS_KEY));
  return (row?.value as AutomationSettings | undefined) ?? { auto: {} };
}

export async function saveAutomationSettings(value: AutomationSettings) {
  await db
    .insert(settings)
    .values({ key: AUTOMATION_SETTINGS_KEY, value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
}

export async function requestApproval(req: {
  actionType: ActionType;
  title: string;
  summary?: string;
  payload?: Record<string, unknown>;
  estimatedCostCents?: number;
  requestedByAgent?: string;
  runId?: string;
}): Promise<{ approvalId: string | null; autoApproved: boolean }> {
  if (isAutoApproved(req.actionType, await getAutomationSettings())) {
    return { approvalId: null, autoApproved: true };
  }
  const [row] = await db
    .insert(approvals)
    .values({
      actionType: req.actionType,
      title: req.title,
      summary: req.summary,
      payload: req.payload ?? {},
      estimatedCostCents: req.estimatedCostCents,
      requestedByAgent: req.requestedByAgent,
      runId: req.runId,
    })
    .returning({ id: approvals.id });
  await db.insert(notifications).values({
    kind: "approval",
    title: `Approval needed: ${req.title}`,
    body: req.summary,
    link: "/approvals",
  });
  return { approvalId: row.id, autoApproved: false };
}

/** Only a pending approval can be decided; returns false if it was already decided. */
export async function decideApproval(id: string, decision: "approved" | "rejected", note?: string): Promise<boolean> {
  const updated = await db
    .update(approvals)
    .set({ status: decision, decisionNote: note ?? null, decidedAt: new Date() })
    .where(and(eq(approvals.id, id), eq(approvals.status, "pending")))
    .returning({ id: approvals.id });
  return updated.length === 1;
}
