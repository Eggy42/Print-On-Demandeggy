import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  Card,
  CardHeader,
  ClassificationBadge,
  DemoTag,
  DirectionPill,
  EvidenceBadge,
  PageHeader,
  ScoreRing,
  Table,
  td,
  th,
} from "@/components/ui";
import { getOpportunity } from "@/lib/data/queries";
import { num, shortDate } from "@/lib/format";

export default async function OpportunityPage({ params }: PageProps<"/opportunities/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getOpportunity(id);
  if (!data) notFound();
  const { opp, trend, observations } = data;

  return (
    <>
      <Link href="/opportunities" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" /> Opportunities
      </Link>
      <PageHeader
        eyebrow={opp.niche ?? "Opportunity"}
        title={opp.title}
        actions={opp.isDemo ? <DemoTag /> : undefined}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-1">
          <div className="flex items-center gap-4">
            <ScoreRing score={opp.score} size={80} />
            <div>
              <ClassificationBadge value={opp.classification} />
              <p className="mt-2 text-xs text-ink-2">
                Confidence {opp.confidence != null ? `${Math.round(opp.confidence * 100)}%` : "—"} · scored {shortDate(opp.scoredAt)}
              </p>
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-ink-3">Est. margin</dt>
              <dd className="font-semibold">{opp.estMarginPct != null ? `${Math.round(opp.estMarginPct)}%` : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">IP risk</dt>
              <dd className="font-semibold capitalize">{opp.ipRisk}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">Seasonality</dt>
              <dd className="font-semibold">{opp.seasonality ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-3">Trend</dt>
              <dd>{trend ? <DirectionPill direction={trend.direction} /> : "—"}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {opp.productTypes.map((p) => (
              <Badge key={p}>{p}</Badge>
            ))}
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-3">Why this score</p>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">{opp.explanation ?? "No explanation recorded."}</p>
            {opp.missingData.length > 0 && (
              <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning-ink">
                Unavailable data: {opp.missingData.join(", ")}. These factors were excluded and confidence was lowered — nothing was
                guessed.
              </p>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Score breakdown" subtitle="Each factor, its weight, and how trustworthy its data is" />
          <Table>
            <thead>
              <tr>
                <th className={th}>Factor</th>
                <th className={th}>Score</th>
                <th className={th}>Weight</th>
                <th className={th}>Evidence</th>
                <th className={th}>Note</th>
              </tr>
            </thead>
            <tbody>
              {opp.factors.map((f) => (
                <tr key={f.key}>
                  <td className={`${td} font-medium`}>{f.label}</td>
                  <td className={td}>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-20 rounded-full bg-surface-2">
                        {f.score != null && <div className="h-1.5 rounded-full bg-[var(--series-1)]" style={{ width: `${f.score}%` }} />}
                      </div>
                      <span className="tabular">{f.score ?? "n/a"}</span>
                    </div>
                  </td>
                  <td className={`${td} tabular text-ink-2`}>{Math.round(f.weight * 100)}%</td>
                  <td className={td}>
                    <EvidenceBadge type={f.evidenceType} />
                  </td>
                  <td className={`${td} text-xs text-ink-2`}>{f.note}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>

      {observations.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="Underlying observations" subtitle={trend ? `Recorded for “${trend.name}”` : undefined} />
          <Table>
            <thead>
              <tr>
                <th className={th}>Date</th>
                <th className={th}>Source</th>
                <th className={th}>Metric</th>
                <th className={th}>Value</th>
                <th className={th}>Evidence</th>
              </tr>
            </thead>
            <tbody>
              {observations.map((o) => (
                <tr key={o.id}>
                  <td className={`${td} whitespace-nowrap`}>{shortDate(o.observedAt)}</td>
                  <td className={td}>{o.source}</td>
                  <td className={td}>{o.metric.replaceAll("_", " ")}</td>
                  <td className={`${td} tabular`}>
                    {o.value != null ? num(o.value) : "unavailable"} <span className="text-xs text-ink-3">{o.unit}</span>
                  </td>
                  <td className={td}>
                    <EvidenceBadge type={o.evidenceType} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
    </>
  );
}
