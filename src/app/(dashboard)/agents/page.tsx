import { Bot, Brush, Cog, LineChart, Search, Wrench } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { RunAgentButton } from "@/components/run-agent-button";
import { Badge, Card, CardHeader, DemoTag, PageHeader, StatTile, Table, td, th } from "@/components/ui";
import { AGENTS, getAgent } from "@/lib/agents/registry";
import type { AgentCategory } from "@/lib/agents/types";
import { getAgentActivity } from "@/lib/data/queries";
import { getEnv } from "@/lib/env";
import { relTime, usd } from "@/lib/format";

export const metadata: Metadata = { title: "Agents" };

const CATEGORY: Record<AgentCategory, { label: string; icon: ReactNode }> = {
  research: { label: "Research", icon: <Search className="size-4" /> },
  analysis: { label: "Analysis", icon: <LineChart className="size-4" /> },
  creative: { label: "Creative", icon: <Brush className="size-4" /> },
  operations: { label: "Operations", icon: <Cog className="size-4" /> },
  system: { label: "System", icon: <Wrench className="size-4" /> },
};

const runTone = { succeeded: "good", failed: "critical", running: "info", skipped: "neutral", queued: "neutral", cancelled: "neutral" } as const;

export default async function AgentsPage() {
  const act = await getAgentActivity();
  const budget = getEnv().DAILY_AI_BUDGET_USD;

  return (
    <>
      <PageHeader
        eyebrow="Operate"
        title="Agent Team"
        description="Every agent, what it does, when it runs, and what it costs. Agents research and prepare; you approve anything that publishes or spends."
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="AI spend today" value={usd(act.spendToday)} hint={`Daily budget ${usd(budget)}`} />
        <StatTile label="AI spend · 30 days" value={usd(act.spend30)} hint={`${act.calls30} API calls`} />
        <StatTile label="Agents ready" value={`${AGENTS.filter((a) => a.status === "ready").length} / ${AGENTS.length}`} hint="More arrive each phase" />
        <StatTile label="Runs logged" value={act.recent.length >= 25 ? "25+" : act.recent.length} hint="Every run keeps a full log" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {AGENTS.map((a) => {
          const last = act.lastRuns.get(a.id);
          const cat = CATEGORY[a.category];
          return (
            <Card key={a.id} className="flex flex-col p-5">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink">{cat.icon}</div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">{a.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {a.status === "ready" ? <Badge tone="good">Ready</Badge> : <Badge>Phase {a.phase}</Badge>}
                    <Badge>{cat.label}</Badge>
                    <Badge>{a.cadence}</Badge>
                    {a.usesPaidApis && <Badge tone="warning">Uses paid APIs</Badge>}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-2">{a.description}</p>
              <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3">
                <div className="text-xs text-ink-3">
                  {last ? (
                    <span className="flex items-center gap-1.5">
                      <Link href={`/agents/runs/${last.id}`} className="hover:text-ink">
                        Last run {relTime(last.createdAt)} · <span className="font-medium">{last.status}</span>
                      </Link>
                      {last.isDemo && <DemoTag />}
                    </span>
                  ) : (
                    "Never run"
                  )}
                </div>
                {a.status === "ready" && <RunAgentButton agentId={a.id} />}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="mt-6">
        <CardHeader title="Recent runs" subtitle="Click a run to see its full log and cost" />
        {act.recent.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-ink-2">No runs yet.</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <th className={th}>Agent</th>
                <th className={th}>Status</th>
                <th className={th}>Trigger</th>
                <th className={th}>Summary</th>
                <th className={th}>Cost</th>
                <th className={th}>When</th>
              </tr>
            </thead>
            <tbody>
              {act.recent.map((r) => (
                <tr key={r.id} className="hover:bg-surface-2/60">
                  <td className={`${td} font-medium`}>
                    <span className="flex items-center gap-1.5">
                      <Link href={`/agents/runs/${r.id}`} className="hover:underline">
                        {getAgent(r.agentId)?.name ?? r.agentId}
                      </Link>
                      {r.isDemo && <DemoTag />}
                    </span>
                  </td>
                  <td className={td}>
                    <Badge tone={runTone[r.status]}>{r.status}</Badge>
                  </td>
                  <td className={`${td} text-ink-2`}>{r.trigger}</td>
                  <td className={`${td} max-w-md truncate text-ink-2`}>{r.summary ?? r.error ?? "—"}</td>
                  <td className={`${td} tabular`}>{usd(r.costUsd, 4)}</td>
                  <td className={`${td} whitespace-nowrap text-ink-3`}>{relTime(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {act.byModel.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="AI cost by model" subtitle="Last 30 days, estimated from published list prices" />
          <Table>
            <thead>
              <tr>
                <th className={th}>Provider</th>
                <th className={th}>Model</th>
                <th className={th}>Calls</th>
                <th className={th}>Est. cost</th>
              </tr>
            </thead>
            <tbody>
              {act.byModel.map((m) => (
                <tr key={`${m.provider}-${m.model}`}>
                  <td className={td}>{m.provider}</td>
                  <td className={`${td} font-mono text-xs`}>{m.model}</td>
                  <td className={`${td} tabular`}>{m.calls}</td>
                  <td className={`${td} tabular`}>{usd(m.total, 4)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-3">
        <Bot className="size-3.5" /> Scheduled runs are configured in Phase 6. You can always run ready agents manually here.
      </p>
    </>
  );
}
