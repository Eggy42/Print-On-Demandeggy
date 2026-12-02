import { Award, Info, Telescope } from "lucide-react";
import type { Metadata } from "next";
import { Badge, Card, CardHeader, DemoTag, EmptyState, EvidenceBadge, PageHeader, Table, td, th } from "@/components/ui";
import { getShops } from "@/lib/data/queries";
import { money, num, relTime } from "@/lib/format";

export const metadata: Metadata = { title: "Etsy Shop Intelligence" };

function Delta({ now, then }: { now: number | null | undefined; then: number | null | undefined }) {
  if (now == null || then == null || now === then) return null;
  const d = now - then;
  return (
    <span className={`ml-1 text-[11px] ${d > 0 ? "text-good-ink" : "text-critical-ink"}`}>
      {d > 0 ? "+" : ""}
      {num(d)}
    </span>
  );
}

export default async function ShopsPage() {
  const shops = await getShops();
  return (
    <>
      <PageHeader
        eyebrow="Discover"
        title="Etsy Shop Intelligence"
        description="Successful shops in our niches, tracked over time: what they sell, how they price, and how customers respond."
      />

      <div className="mb-5 flex items-start gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-xs text-ink-2">
        <Info className="mt-px size-4 shrink-0 text-info-ink" />
        <p>
          Review counts and favorites are <strong>engagement signals, not sales</strong>. Bestseller badges are not available through
          Etsy&apos;s API and are only shown when observed from a permitted source. Shop sales totals appear only when Etsy itself reports
          them.
        </p>
      </div>

      {shops.length === 0 ? (
        <Card>
          <EmptyState icon={<Telescope className="size-5" />} title="No shops monitored yet">
            The Etsy Market Research and Competitor Intelligence agents (Phase 2) will add shops here once your Etsy developer app is
            approved.
          </EmptyState>
        </Card>
      ) : (
        <div className="space-y-6">
          {shops.map((s) => (
            <Card key={s.id}>
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    {s.shopName} {s.isDemo && <DemoTag />}
                  </span>
                }
                subtitle={`Checked ${relTime(s.lastCheckedAt)} · ${s.snapshots} snapshot${s.snapshots === 1 ? "" : "s"} of history`}
                action={
                  <div className="hidden flex-wrap justify-end gap-1 sm:flex">
                    {s.categories.map((c) => (
                      <Badge key={c}>{c}</Badge>
                    ))}
                  </div>
                }
              />
              <div className="grid grid-cols-2 gap-4 border-b border-line px-5 py-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-ink-3">Active listings</p>
                  <p className="text-lg font-semibold tabular">
                    {num(s.latest?.activeListingCount)}
                    <Delta now={s.latest?.activeListingCount} then={s.first?.activeListingCount} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-3">Shop reviews</p>
                  <p className="text-lg font-semibold tabular">
                    {num(s.latest?.reviewCount)}
                    <Delta now={s.latest?.reviewCount} then={s.first?.reviewCount} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-3">Average rating</p>
                  <p className="text-lg font-semibold tabular">{s.latest?.reviewAverage?.toFixed(2) ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-3">Reported sales</p>
                  <p className="text-lg font-semibold tabular">
                    {s.latest?.reportedSalesCount != null ? num(s.latest.reportedSalesCount) : <span className="text-sm text-ink-3">Not reported</span>}
                  </p>
                </div>
              </div>
              {s.listings.length > 0 && (
                <Table>
                  <thead>
                    <tr>
                      <th className={th}>Listing</th>
                      <th className={th}>Category</th>
                      <th className={th}>Price</th>
                      <th className={th}>Favorites</th>
                      <th className={th}>Reviews</th>
                      <th className={th}>Bestseller</th>
                      <th className={th}>Evidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.listings.map((l) => (
                      <tr key={l.id}>
                        <td className={`${td} font-medium`}>{l.title}</td>
                        <td className={`${td} text-ink-2`}>{l.category ?? "—"}</td>
                        <td className={`${td} tabular`}>{money(l.snap?.priceCents)}</td>
                        <td className={`${td} tabular`}>{num(l.snap?.favorites)}</td>
                        <td className={`${td} tabular`}>{num(l.snap?.reviewCount)}</td>
                        <td className={td}>
                          {l.snap?.bestsellerBadge ? (
                            <Badge tone="accent" icon={<Award className="size-3" />}>
                              Observed
                            </Badge>
                          ) : (
                            <span className="text-xs text-ink-3">Unknown</span>
                          )}
                        </td>
                        <td className={td}>{l.snap ? <EvidenceBadge type={l.snap.evidenceType} /> : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
