import { Check, ClipboardCheck, Lock, X } from "lucide-react";
import type { Metadata } from "next";
import { Badge, Card, CardHeader, DemoTag, EmptyState, PageHeader, Table, buttonClass, td, th } from "@/components/ui";
import { getAgent } from "@/lib/agents/registry";
import { getApprovals } from "@/lib/data/queries";
import { money, relTime } from "@/lib/format";
import { ACTION_POLICIES, type ActionType } from "@/lib/governance/policy";
import { decideApprovalAction } from "../actions";

export const metadata: Metadata = { title: "Approvals" };

const statusTone = { approved: "good", rejected: "critical", executed: "info", failed: "critical", expired: "neutral", pending: "warning" } as const;

export default async function ApprovalsPage() {
  const { pending, history } = await getApprovals();
  return (
    <>
      <PageHeader
        eyebrow="Operate"
        title="Approvals"
        description="Agents never publish, spend money or make irreversible changes on their own. Those actions wait here for you."
      />

      <Card>
        <CardHeader title={`Waiting for you (${pending.length})`} />
        {pending.length === 0 ? (
          <EmptyState icon={<ClipboardCheck className="size-5" />} title="Nothing needs your approval">
            Publishing listings, ordering samples, ads and subscriptions will appear here.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {pending.map((a) => {
              const policy = ACTION_POLICIES[a.actionType as ActionType];
              return (
                <li key={a.id} className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="accent" icon={policy?.locked ? <Lock className="size-3" /> : undefined}>
                        {policy?.label ?? a.actionType}
                      </Badge>
                      {a.isDemo && <DemoTag />}
                    </div>
                    <p className="mt-1.5 font-semibold">{a.title}</p>
                    {a.summary && <p className="mt-0.5 text-sm text-ink-2">{a.summary}</p>}
                    <p className="mt-1 text-xs text-ink-3">
                      Requested by {a.requestedByAgent ? (getAgent(a.requestedByAgent)?.name ?? a.requestedByAgent) : "system"} ·{" "}
                      {relTime(a.createdAt)}
                      {a.estimatedCostCents != null && <> · Estimated cost {money(a.estimatedCostCents)}</>}
                    </p>
                  </div>
                  <form action={decideApprovalAction} className="flex shrink-0 gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <button name="decision" value="rejected" className={buttonClass.secondary}>
                      <X className="size-4" /> Reject
                    </button>
                    <button name="decision" value="approved" className={buttonClass.accent}>
                      <Check className="size-4" /> Approve
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <p className="mt-3 text-xs text-ink-3">
        In Phase 1, approving records your decision. From Phase 4 onward, approved actions are carried out by the matching integration and
        the result is logged here.
      </p>

      {history.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="Decision history" />
          <Table>
            <thead>
              <tr>
                <th className={th}>Action</th>
                <th className={th}>Decision</th>
                <th className={th}>Decided</th>
              </tr>
            </thead>
            <tbody>
              {history.map((a) => (
                <tr key={a.id}>
                  <td className={td}>
                    <span className="flex items-center gap-1.5 font-medium">
                      {a.title} {a.isDemo && <DemoTag />}
                    </span>
                  </td>
                  <td className={td}>
                    <Badge tone={statusTone[a.status]}>{a.status}</Badge>
                  </td>
                  <td className={`${td} text-ink-3`}>{relTime(a.decidedAt)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
    </>
  );
}
