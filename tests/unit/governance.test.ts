import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { approvals, notifications } from "@/lib/db/schema";
import { decideApproval, requestApproval, saveAutomationSettings } from "@/lib/governance/approvals";
import { ACTION_POLICIES, isAutoApproved, type ActionType } from "@/lib/governance/policy";

const LOCKED: ActionType[] = [
  "publish_listing",
  "purchase_sample",
  "activate_ads",
  "increase_ad_budget",
  "add_subscription",
  "financial_change",
  "delete_published_product",
];

describe("approval policy", () => {
  it("never auto-approves publishing, spending or irreversible actions — even if settings say so", () => {
    const everythingOn = { auto: Object.fromEntries(Object.keys(ACTION_POLICIES).map((k) => [k, true])) };
    for (const action of LOCKED) {
      expect(ACTION_POLICIES[action].locked).toBe(true);
      expect(isAutoApproved(action, everythingOn)).toBe(false);
    }
  });

  it("lets the owner switch low-risk steps on and off", () => {
    expect(isAutoApproved("prepare_listing_draft", undefined)).toBe(true);
    expect(isAutoApproved("prepare_listing_draft", { auto: { prepare_listing_draft: false } })).toBe(false);
  });
});

describe("approval queue", () => {
  it("queues locked actions with a notification", async () => {
    const res = await requestApproval({ actionType: "publish_listing", title: "Publish X", estimatedCostCents: 20 });
    expect(res.autoApproved).toBe(false);
    const [row] = await db.select().from(approvals).where(eq(approvals.id, res.approvalId!));
    expect(row.status).toBe("pending");
    expect(await db.select().from(notifications)).toHaveLength(1);
  });

  it("skips the queue for auto-approved low-risk actions and respects saved settings", async () => {
    expect(await requestApproval({ actionType: "generate_designs", title: "x" })).toEqual({ approvalId: null, autoApproved: true });
    await saveAutomationSettings({ auto: { generate_designs: false } });
    expect((await requestApproval({ actionType: "generate_designs", title: "x" })).autoApproved).toBe(false);
  });

  it("lets a decision be made only once", async () => {
    const { approvalId } = await requestApproval({ actionType: "purchase_sample", title: "Sample" });
    expect(await decideApproval(approvalId!, "rejected")).toBe(true);
    expect(await decideApproval(approvalId!, "approved")).toBe(false);
    const [row] = await db.select().from(approvals).where(eq(approvals.id, approvalId!));
    expect(row.status).toBe("rejected");
  });
});
