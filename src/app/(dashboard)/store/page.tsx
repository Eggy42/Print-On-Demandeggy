import { AlertTriangle, Store } from "lucide-react";
import type { Metadata } from "next";
import { Badge, Card, CardHeader, DemoTag, EmptyState, PageHeader, Table, td, th } from "@/components/ui";
import { getStore } from "@/lib/data/queries";
import { money, pct, shortDate } from "@/lib/format";

export const metadata: Metadata = { title: "Store" };

const LISTING_TONE = {
  draft: "neutral",
  pending_approval: "warning",
  approved: "info",
  published: "good",
  failed: "critical",
  deactivated: "neutral",
} as const;

export default async function StorePage() {
  const { listings, products, orders } = await getStore();
  const empty = !listings.length && !products.length && !orders.length;
  return (
    <>
      <PageHeader
        eyebrow="Sell"
        title="Store Management"
        description="Draft and published listings, product configurations with real costs and margins, and recent orders."
      />
      {empty ? (
        <Card>
          <EmptyState icon={<Store className="size-5" />} title="Nothing in the store yet">
            Phase 4 connects Printify (products, costs, mockups) and prepares Etsy listing drafts. Nothing is published without your
            approval.
          </EmptyState>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader title="Listings" subtitle="Drafts wait for your approval before publishing" />
            <Table>
              <thead>
                <tr>
                  <th className={th}>Title</th>
                  <th className={th}>Product</th>
                  <th className={th}>Channel</th>
                  <th className={th}>Price</th>
                  <th className={th}>Status</th>
                  <th className={th}>Published</th>
                </tr>
              </thead>
              <tbody>
                {listings.map(({ listing: l, productType }) => (
                  <tr key={l.id}>
                    <td className={`${td} font-medium`}>
                      <span className="flex items-center gap-1.5">
                        {l.title} {l.isDemo && <DemoTag />}
                      </span>
                    </td>
                    <td className={`${td} text-ink-2`}>{productType ?? "—"}</td>
                    <td className={`${td} capitalize text-ink-2`}>{l.channel}</td>
                    <td className={`${td} tabular`}>{money(l.priceCents)}</td>
                    <td className={td}>
                      <Badge tone={LISTING_TONE[l.status]}>{l.status.replace("_", " ")}</Badge>
                    </td>
                    <td className={`${td} text-ink-2`}>{shortDate(l.publishedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>

          <Card>
            <CardHeader title="Product configurations" subtitle="Production + shipping costs and estimated gross profit per unit" />
            <Table>
              <thead>
                <tr>
                  <th className={th}>Product</th>
                  <th className={th}>Type</th>
                  <th className={th}>Production</th>
                  <th className={th}>Shipping</th>
                  <th className={th}>Retail</th>
                  <th className={th}>Est. profit</th>
                  <th className={th}>Margin</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className={`${td} font-medium`}>
                      <span className="flex items-center gap-1.5">
                        {p.title} {p.isDemo && <DemoTag />}
                      </span>
                    </td>
                    <td className={`${td} text-ink-2`}>{p.productType}</td>
                    <td className={`${td} tabular`}>{money(p.productionCostCents)}</td>
                    <td className={`${td} tabular`}>{money(p.shippingCostCents)}</td>
                    <td className={`${td} tabular`}>{money(p.retailPriceCents)}</td>
                    <td className={`${td} tabular`}>{money(p.estGrossProfitCents)}</td>
                    <td className={td}>
                      {p.lowMargin ? (
                        <Badge tone="serious" icon={<AlertTriangle className="size-3" />}>
                          {pct(p.marginPct)} low
                        </Badge>
                      ) : (
                        <span className="tabular">{pct(p.marginPct)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <p className="px-5 py-3 text-xs text-ink-3">
              Est. profit = retail − production − shipping − Etsy fees (transaction + payment processing). Excludes ads and refunds.
            </p>
          </Card>

          <Card>
            <CardHeader title="Recent orders" />
            {orders.length === 0 ? (
              <EmptyState title="No orders yet" />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <th className={th}>Date</th>
                    <th className={th}>Order</th>
                    <th className={th}>Listing</th>
                    <th className={th}>Revenue</th>
                    <th className={th}>Fulfillment</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(({ order: o, title }) => (
                    <tr key={o.id}>
                      <td className={`${td} whitespace-nowrap`}>{shortDate(o.orderedAt)}</td>
                      <td className={`${td} font-mono text-xs`}>
                        <span className="flex items-center gap-1.5">
                          {o.externalOrderId} {o.isDemo && <DemoTag />}
                        </span>
                      </td>
                      <td className={`${td} text-ink-2`}>{title?.replace(" — demo listing", "") ?? "—"}</td>
                      <td className={`${td} tabular`}>{money(o.revenueCents)}</td>
                      <td className={td}>
                        <Badge tone={o.status === "fulfilled" ? "good" : "neutral"}>{o.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
