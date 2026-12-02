import clsx from "clsx";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, CardHeader, DemoTag, PageHeader, Table, td, th } from "@/components/ui";
import { getAgent } from "@/lib/agents/registry";
import { getRun } from "@/lib/data/queries";
import { num, usd } from "@/lib/format";

const runTone = { succeeded: "good", failed: "critical", running: "info", skipped: "neutral", queued: "neutral", cancelled: "neutral" } as const;
const levelClass = { debug: "text-ink-3", info: "text-ink-2", warn: "text-warning-ink", error: "text-critical-ink" } as const;

export default async function RunPage({ params }: PageProps<"/agents/runs/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getRun(id);
  if (!data) notFound();
  const { run, events, usage } = data;

  return (
    <>
      <Link href="/agents" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" /> Agents
      </Link>
      <PageHeader
        eyebrow="Agent run"
        title={getAgent(run.agentId)?.name ?? run.agentId}
        description={run.summary ?? run.error ?? undefined}
        actions={
          <>
            {run.isDemo && <DemoTag />}
            <Badge tone={runTone[run.status]}>{run.status}</Badge>
          </>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Started", run.startedAt?.toLocaleString("en-US") ?? "—"],
          ["Duration", run.durationMs != null ? `${(run.durationMs / 1000).toFixed(1)} s` : "—"],
          ["Attempts", String(run.attempts)],
          ["AI cost", usd(run.costUsd, 4)],
        ].map(([k, v]) => (
          <Card key={k} className="p-4">
            <p className="text-xs text-ink-3">{k}</p>
            <p className="mt-1 text-sm font-semibold">{v}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Log" />
        {events.length === 0 ? (
          <p className="px-5 py-6 text-sm text-ink-2">No log entries.</p>
        ) : (
          <ol className="divide-y divide-line font-mono text-xs">
            {events.map((e) => (
              <li key={e.id} className="flex gap-3 px-5 py-2">
                <span className="shrink-0 text-ink-3">{e.createdAt.toISOString().slice(11, 19)}</span>
                <span className={clsx("w-10 shrink-0 uppercase", levelClass[e.level])}>{e.level}</span>
                <span className="min-w-0 break-words text-ink">{e.message}</span>
              </li>
            ))}
          </ol>
        )}
      </Card>

      {usage.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="AI usage" />
          <Table>
            <thead>
              <tr>
                <th className={th}>Model</th>
                <th className={th}>Purpose</th>
                <th className={th}>Input tokens</th>
                <th className={th}>Output tokens</th>
                <th className={th}>Web searches</th>
                <th className={th}>Est. cost</th>
              </tr>
            </thead>
            <tbody>
              {usage.map((u) => (
                <tr key={u.id}>
                  <td className={`${td} font-mono text-xs`}>{u.model}</td>
                  <td className={td}>{u.purpose}</td>
                  <td className={`${td} tabular`}>{num(u.inputTokens)}</td>
                  <td className={`${td} tabular`}>{num(u.outputTokens)}</td>
                  <td className={`${td} tabular`}>{u.webSearchRequests}</td>
                  <td className={`${td} tabular`}>{usd(u.costUsd, 4)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      {run.output != null && (
        <Card className="mt-6">
          <CardHeader title="Structured output" />
          <pre className="overflow-x-auto px-5 py-4 text-xs leading-relaxed text-ink-2">{JSON.stringify(run.output, null, 2)}</pre>
        </Card>
      )}
    </>
  );
}
