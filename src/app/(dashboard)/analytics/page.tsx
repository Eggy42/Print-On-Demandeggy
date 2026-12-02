import { ChartLine, Layers } from "lucide-react";
import type { Metadata } from "next";
import { ConversionChart, RevenueProfitChart, SalesByTypeChart, type WeeklyPoint } from "@/components/charts";
import { Card, CardHeader, DemoTag, EmptyState, PageHeader, StatTile, Table, td, th } from "@/components/ui";
import { getAnalytics } from "@/lib/data/queries";
import { money, usd } from "@/lib/format";

export const metadata: Metadata = { title: "Analytics" };

function toWeeks(days: { day: string; revenue: number; profit: number }[]): WeeklyPoint[] {
  // Count back from today so every point is a full 7 days (a partial week would fake a drop).
  const out: WeeklyPoint[] = [];
  for (let i = days.length % 7; i + 7 <= days.length; i += 7) {
    const chunk = days.slice(i, i + 7);
    out.push({
      week: chunk[0].day,
      revenue: Math.round(chunk.reduce((a, d) => a + d.revenue, 0) * 100) / 100,
      profit: Math.round(chunk.reduce((a, d) => a + d.profit, 0) * 100) / 100,
    });
  }
  return out;
}

export default async function AnalyticsPage() {
  const a = await getAnalytics();
  if (!a.hasData) {
    return (
      <>
        <PageHeader eyebrow="Sell" title="Analytics" description="Revenue, profit, conversion and what actually sells." />
        <Card>
          <EmptyState icon={<ChartLine className="size-5" />} title="No sales data yet">
            Phase 5 connects real Etsy orders and listing stats. Until then this page stays empty — it never shows invented numbers unless
            you load the labelled demo data from Settings.
          </EmptyState>
        </Card>
      </>
    );
  }

  const weeks = toWeeks(a.days);
  const revenue = a.days.reduce((s, d) => s + d.revenue, 0);
  const profit = a.days.reduce((s, d) => s + d.profit, 0);
  const totalViews = a.conversion.reduce((s, c) => s + c.views, 0);
  const totalOrders = a.conversion.reduce((s, c) => s + c.orders, 0);

  return (
    <>
      <PageHeader
        eyebrow="Sell"
        title="Analytics"
        description="Last 60 days. Revenue, estimated profit, conversion and what actually sells."
        actions={a.isDemo ? <DemoTag /> : undefined}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Revenue · 60 days" value={usd(revenue)} demo={a.isDemo} />
        <StatTile label="Est. profit · 60 days" value={usd(profit)} demo={a.isDemo} />
        <StatTile label="Profit margin" value={revenue ? `${Math.round((profit / revenue) * 100)}%` : "—"} demo={a.isDemo} />
        <StatTile
          label="Views → orders"
          value={totalViews ? `${((totalOrders / totalViews) * 100).toFixed(2)}%` : "—"}
          hint={`${totalOrders} orders from ${totalViews.toLocaleString()} views`}
          demo={a.isDemo}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Revenue and estimated profit" subtitle="Weekly totals, US dollars" />
          <div className="p-4">
            <RevenueProfitChart data={weeks} />
          </div>
          <details className="border-t border-line px-5 py-3 text-sm">
            <summary className="cursor-pointer text-xs font-medium text-ink-2">Show as table</summary>
            <Table>
              <thead>
                <tr>
                  <th className={th}>Week of</th>
                  <th className={th}>Revenue</th>
                  <th className={th}>Est. profit</th>
                </tr>
              </thead>
              <tbody>
                {weeks.map((w) => (
                  <tr key={w.week}>
                    <td className={td}>{w.week}</td>
                    <td className={`${td} tabular`}>{usd(w.revenue)}</td>
                    <td className={`${td} tabular`}>{usd(w.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </details>
        </Card>

        <Card>
          <CardHeader title="Sales by product type" subtitle="Revenue, all time" />
          <div className="p-4">
            <SalesByTypeChart data={a.byType} />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Conversion rate" subtitle="Orders ÷ listing views, weekly" />
          <div className="p-4">
            <ConversionChart data={a.conversion} />
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Top products" subtitle="Best-performing listings by revenue" />
          <Table>
            <thead>
              <tr>
                <th className={th}>Product</th>
                <th className={th}>Type</th>
                <th className={th}>Orders</th>
                <th className={th}>Revenue</th>
                <th className={th}>Est. profit</th>
              </tr>
            </thead>
            <tbody>
              {a.topProducts.map((p) => (
                <tr key={p.listingId}>
                  <td className={`${td} font-medium`}>{p.title.replace(" — demo listing", "")}</td>
                  <td className={`${td} text-ink-2`}>{p.productType ?? "—"}</td>
                  <td className={`${td} tabular`}>{p.orders}</td>
                  <td className={`${td} tabular`}>{money(p.revenue)}</td>
                  <td className={`${td} tabular text-good-ink`}>{money(p.profit)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>

      <Card className="mt-6">
        <EmptyState icon={<Layers className="size-5" />} title="Trend performance arrives in Phase 5">
          Once real sales link back to the trends and opportunities that produced them, this shows which research signals actually lead to
          sales — and feeds that back into scoring.
        </EmptyState>
      </Card>
    </>
  );
}
