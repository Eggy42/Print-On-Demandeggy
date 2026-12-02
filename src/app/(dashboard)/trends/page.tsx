import { Flame } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Badge,
  Card,
  ClassificationBadge,
  DemoTag,
  DirectionPill,
  EmptyState,
  EvidenceBadge,
  PageHeader,
  ScoreRing,
  Sparkline,
  Table,
  td,
  th,
} from "@/components/ui";
import { getTrends } from "@/lib/data/queries";
import { num, shortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Trending Now" };

const SOURCE_LABELS: Record<string, string> = {
  google_trends: "Google Trends",
  pinterest: "Pinterest",
  reddit: "Reddit",
  etsy_api: "Etsy API",
  web_research: "Web research",
};

function competitionLevel(listings: number | null | undefined) {
  if (listings == null) return { label: "Unknown", tone: "neutral" as const };
  if (listings < 3000) return { label: "Low", tone: "good" as const };
  if (listings < 12000) return { label: "Medium", tone: "warning" as const };
  return { label: "High", tone: "serious" as const };
}

export default async function TrendsPage() {
  const rows = await getTrends();
  return (
    <>
      <PageHeader
        eyebrow="Discover"
        title="Trending Now"
        description="Interests the trend agents are tracking, with where each signal came from and how much to trust it."
      />
      <Card>
        {rows.length === 0 ? (
          <EmptyState icon={<Flame className="size-5" />} title="No trends tracked yet">
            In Phase 2 the Viral Trend Discovery agent will record observations from Google Trends, Pinterest, Reddit, Etsy and the
            public web, and keep their history so you can see what&apos;s rising or fading.
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <th className={th}>Trend</th>
                <th className={th}>Sources</th>
                <th className={th}>Discovered</th>
                <th className={th}>Demand signal</th>
                <th className={th}>Competition</th>
                <th className={th}>Direction</th>
                <th className={th}>Opportunity</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const comp = competitionLevel(t.competition?.value);
                return (
                  <tr key={t.id} className="hover:bg-surface-2/60">
                    <td className={td}>
                      <p className="min-w-40 font-medium">{t.name}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-3">
                        {t.category ?? "—"} {t.isDemo && <DemoTag />}
                      </p>
                    </td>
                    <td className={td}>
                      <div className="flex flex-wrap gap-1">
                        {t.sources.map((s) => (
                          <Badge key={s}>{SOURCE_LABELS[s] ?? s}</Badge>
                        ))}
                      </div>
                    </td>
                    <td className={`${td} whitespace-nowrap text-ink-2`}>{shortDate(t.firstSeenAt)}</td>
                    <td className={td}>
                      <div className="flex items-center gap-3">
                        <Sparkline values={t.series} label={`${t.name}: search interest over time`} />
                        <div>
                          <p className="font-semibold tabular">{t.demand?.value != null ? num(t.demand.value) : "—"}</p>
                          {t.demand ? <EvidenceBadge type={t.demand.evidenceType} /> : <EvidenceBadge type="unavailable" />}
                        </div>
                      </div>
                    </td>
                    <td className={td}>
                      <Badge tone={comp.tone}>{comp.label}</Badge>
                      <p className="mt-1 text-xs text-ink-3 tabular">
                        {t.competition?.value != null ? `${num(t.competition.value, { compact: true })} listings` : "No count yet"}
                      </p>
                    </td>
                    <td className={td}>
                      <DirectionPill direction={t.direction} />
                    </td>
                    <td className={td}>
                      {t.opportunity ? (
                        <Link href={`/opportunities/${t.opportunity.id}`} className="flex items-center gap-2.5 hover:opacity-80">
                          <ScoreRing score={t.opportunity.score} size={40} />
                          <ClassificationBadge value={t.opportunity.classification} />
                        </Link>
                      ) : (
                        <span className="text-xs text-ink-3">Not scored</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
      <p className="mt-3 text-xs text-ink-3">
        Demand signal = latest relative search-interest index (0–100). Competition = active competing Etsy listings for the trend&apos;s
        keywords. Neither is a sales figure.
      </p>
    </>
  );
}
