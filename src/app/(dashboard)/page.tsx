import { ArrowRight, Bot, ClipboardCheck, DollarSign, Flame, Package, ShoppingBag, Store, Target, TrendingUp } from "lucide-react";
import Link from "next/link";
import { RunAgentButton } from "@/components/run-agent-button";
import {
  Badge,
  Card,
  CardHeader,
  ClassificationBadge,
  DemoTag,
  DirectionPill,
  EmptyState,
  PageHeader,
  ScoreRing,
  Sparkline,
  StatTile,
  buttonClass,
} from "@/components/ui";
import { getAgent } from "@/lib/agents/registry";
import { getOverview } from "@/lib/data/queries";
import { money, relTime } from "@/lib/format";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

const runTone = { succeeded: "good", failed: "critical", running: "info", skipped: "neutral", queued: "neutral", cancelled: "neutral" } as const;

export default async function OverviewPage() {
  const o = await getOverview();
  const s = o.stats;
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={`${greeting()}.`}
        description="What's trending, what's selling, what your agents found, and what to launch next."
        actions={
          <>
            <Link href="/opportunities" className={buttonClass.secondary}>
              <Target className="size-4" /> All opportunities
            </Link>
            <RunAgentButton agentId="system-check" label="Run health check" variant="primary" />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Products" value={s.products} demo={s.productsDemo} icon={<Package className="size-3.5" />} />
        <StatTile label="Published listings" value={s.published} demo={s.publishedDemo} icon={<Store className="size-3.5" />} />
        <StatTile label="Orders · 30 days" value={s.orders30} demo={s.ordersDemo} icon={<ShoppingBag className="size-3.5" />} />
        <StatTile label="Revenue · 30 days" value={money(s.revenue30)} demo={s.ordersDemo} icon={<DollarSign className="size-3.5" />} />
        <StatTile
          label="Est. profit · 30 days"
          value={money(s.profit30)}
          demo={s.ordersDemo}
          hint="After production, shipping, fees, ads & refunds"
          icon={<TrendingUp className="size-3.5" />}
        />
        <StatTile
          label="Awaiting approval"
          value={s.pending}
          icon={<ClipboardCheck className="size-3.5" />}
          hint={s.pending ? <Link href="/approvals" className="font-medium text-accent-ink">Review now →</Link> : "Nothing waiting"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="What to launch next"
            subtitle="Highest-scoring validated opportunities"
            action={
              <Link href="/opportunities" className="text-xs font-medium text-accent-ink hover:underline">
                View all
              </Link>
            }
          />
          {o.topOpps.length === 0 ? (
            <EmptyState icon={<Target className="size-5" />} title="No opportunities yet">
              The Opportunity Scoring agent (Phase 2) will rank niches here, with a written explanation for every score.
            </EmptyState>
          ) : (
            <ul>
              {o.topOpps.map((opp) => (
                <li key={opp.id} className="border-b border-line last:border-0">
                  <Link href={`/opportunities/${opp.id}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-surface-2">
                    <ScoreRing score={opp.score} size={48} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate text-sm font-semibold text-ink">
                        <span className="truncate">{opp.title}</span>
                        {opp.isDemo && <DemoTag />}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <ClassificationBadge value={opp.classification} />
                        {opp.productTypes.slice(0, 3).map((p) => (
                          <Badge key={p}>{p}</Badge>
                        ))}
                      </div>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-xs text-ink-3">Est. margin</p>
                      <p className="text-sm font-semibold tabular">{opp.estMarginPct != null ? `${Math.round(opp.estMarginPct)}%` : "—"}</p>
                    </div>
                    <ArrowRight className="size-4 text-ink-3" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Latest trend discoveries"
            subtitle="Newest signals from the trend agents"
            action={
              <Link href="/trends" className="text-xs font-medium text-accent-ink hover:underline">
                View all
              </Link>
            }
          />
          {o.latestTrends.length === 0 ? (
            <EmptyState icon={<Flame className="size-5" />} title="No trends tracked yet">
              Trend Discovery (Phase 2) will log rising interests from Google Trends, Pinterest, Reddit and Etsy.
            </EmptyState>
          ) : (
            <ul>
              {o.latestTrends.map((t) => (
                <li key={t.id} className="flex items-center gap-3 border-b border-line px-5 py-3 last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                      <span className="truncate">{t.name}</span>
                      {t.isDemo && <DemoTag />}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-ink-3">
                      <DirectionPill direction={t.direction} />
                      <span>found {relTime(t.firstSeenAt)}</span>
                    </div>
                  </div>
                  <Sparkline values={t.series} label={`${t.name} search interest`} width={72} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Agent activity"
            action={
              <Link href="/agents" className="text-xs font-medium text-accent-ink hover:underline">
                All agents
              </Link>
            }
          />
          {o.recentRuns.length === 0 ? (
            <EmptyState icon={<Bot className="size-5" />} title="No agent runs yet">
              Run the health check above to see the agent framework in action.
            </EmptyState>
          ) : (
            <ul>
              {o.recentRuns.map((r) => (
                <li key={r.id} className="border-b border-line last:border-0">
                  <Link href={`/agents/runs/${r.id}`} className="block px-5 py-3 hover:bg-surface-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium">{getAgent(r.agentId)?.name ?? r.agentId}</p>
                      <Badge tone={runTone[r.status]}>{r.status}</Badge>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-ink-2">{r.summary ?? r.error ?? "—"}</p>
                    <p className="mt-0.5 text-[11px] text-ink-3">
                      {relTime(r.createdAt)} · {r.trigger}
                      {r.isDemo && " · demo"}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Pending approvals"
            subtitle="Nothing publishes or spends money without you"
            action={
              <Link href="/approvals" className="text-xs font-medium text-accent-ink hover:underline">
                Open
              </Link>
            }
          />
          {o.pendingApprovals.length === 0 ? (
            <EmptyState icon={<ClipboardCheck className="size-5" />} title="All clear">
              Publishing, samples, ads and subscriptions will queue here for your decision.
            </EmptyState>
          ) : (
            <ul>
              {o.pendingApprovals.map((a) => (
                <li key={a.id} className="border-b border-line px-5 py-3 last:border-0">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <span className="line-clamp-1">{a.title}</span>
                    {a.isDemo && <DemoTag />}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-3">
                    {a.estimatedCostCents != null ? `Cost ${money(a.estimatedCostCents)} · ` : ""}
                    {relTime(a.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Top-performing products" subtitle="By revenue, all time" />
          {o.topProducts.length === 0 ? (
            <EmptyState icon={<ShoppingBag className="size-5" />} title="No sales yet">
              Real orders appear here once the Sales agent connects to Etsy (Phase 5).
            </EmptyState>
          ) : (
            <ul>
              {o.topProducts.map((p, i) => (
                <li key={p.listingId} className="flex items-center gap-3 border-b border-line px-5 py-3 last:border-0">
                  <span className="w-4 text-xs font-semibold text-ink-3 tabular">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-medium">
                      <span className="truncate">{p.title.replace(" — demo listing", "")}</span>
                      {p.demo && <DemoTag />}
                    </p>
                    <p className="text-xs text-ink-3">
                      {p.productType} · {p.orders} orders
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold tabular">{money(p.revenue)}</p>
                    <p className="text-[11px] text-good-ink tabular">{money(p.profit)} profit</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
