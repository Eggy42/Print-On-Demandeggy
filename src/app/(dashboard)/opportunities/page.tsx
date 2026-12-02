import clsx from "clsx";
import { ShieldCheck, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, ClassificationBadge, DemoTag, EmptyState, PageHeader, ScoreRing } from "@/components/ui";
import { getOpportunities, type OppSort } from "@/lib/data/queries";

export const metadata: Metadata = { title: "Opportunities" };

const SORTS: { key: OppSort; label: string }[] = [
  { key: "score", label: "Highest score" },
  { key: "growth", label: "Fastest growing" },
  { key: "competition", label: "Lowest competition" },
  { key: "profit", label: "Highest est. margin" },
  { key: "seasonal", label: "Most seasonal" },
];

export default async function OpportunitiesPage({ searchParams }: PageProps<"/opportunities">) {
  const sp = await searchParams;
  const sort = (SORTS.find((s) => s.key === sp.sort)?.key ?? "score") as OppSort;
  const rows = await getOpportunities(sort);

  return (
    <>
      <PageHeader
        eyebrow="Discover"
        title="Product Opportunities"
        description="Every scored opportunity, with the evidence behind it. Only validated opportunities move on to design."
      />
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Sort opportunities">
        {SORTS.map((s) => (
          <Link
            key={s.key}
            href={s.key === "score" ? "/opportunities" : `/opportunities?sort=${s.key}`}
            role="tab"
            aria-selected={sort === s.key}
            className={clsx(
              "rounded-full border px-3 py-1.5 text-[13px] font-medium transition",
              sort === s.key ? "border-ink bg-ink text-canvas" : "border-line-strong bg-surface text-ink-2 hover:text-ink",
            )}
          >
            {s.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={<Target className="size-5" />} title="No opportunities yet">
            The scoring agent (Phase 2) combines Etsy and trend data into a 0–100 score with a written explanation. Missing data is
            labelled, never invented.
          </EmptyState>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((o) => (
            <Link key={o.id} href={`/opportunities/${o.id}`} className="group">
              <Card className="flex h-full flex-col p-5 transition group-hover:border-line-strong group-hover:shadow-md">
                <div className="flex items-start gap-4">
                  <ScoreRing score={o.score} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug text-ink">{o.title}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <ClassificationBadge value={o.classification} />
                      {o.isDemo && <DemoTag />}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5">
                  {o.factors.slice(0, 4).map((f) => (
                    <div key={f.key} className="flex items-center gap-2 text-xs">
                      <span className="w-36 shrink-0 truncate text-ink-2">{f.label}</span>
                      <div className="h-1.5 flex-1 rounded-full bg-surface-2">
                        {f.score != null && <div className="h-1.5 rounded-full bg-[var(--series-1)]" style={{ width: `${f.score}%` }} />}
                      </div>
                      <span className="w-7 text-right font-medium tabular">{f.score ?? "n/a"}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {o.productTypes.map((p) => (
                    <Badge key={p}>{p}</Badge>
                  ))}
                </div>

                <div className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
                  <div>
                    <p className="text-ink-3">Est. margin</p>
                    <p className="font-semibold tabular">{o.estMarginPct != null ? `${Math.round(o.estMarginPct)}%` : "—"}</p>
                  </div>
                  <div>
                    <p className="text-ink-3">Confidence</p>
                    <p className="font-semibold tabular">{o.confidence != null ? `${Math.round(o.confidence * 100)}%` : "—"}</p>
                  </div>
                  <div>
                    <p className="text-ink-3">IP risk</p>
                    <p className="flex items-center gap-1 font-semibold capitalize">
                      {o.ipRisk === "low" && <ShieldCheck className="size-3.5 text-good-ink" />}
                      {o.ipRisk}
                    </p>
                  </div>
                </div>
                {o.missingData.length > 0 && (
                  <p className="mt-2 text-[11px] text-warning-ink">Missing data: {o.missingData.join(", ")} — confidence lowered</p>
                )}
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
