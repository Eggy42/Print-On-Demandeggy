import clsx from "clsx";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CircleHelp,
  Eye,
  Calculator,
  Sparkles,
  TrendingDown,
  Minus,
  Flame,
  CircleDot,
  Ban,
} from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-medium uppercase tracking-[0.14em] text-accent-ink">{eyebrow}</p>}
        <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight text-ink sm:text-[32px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={clsx("rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(20,20,30,0.04)]", className)}>{children}</section>;
}

export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-ink-2">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  demo,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  demo?: boolean;
  icon?: ReactNode;
}) {
  return (
    <Card className="p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-ink-2">
        {icon}
        {label}
      </p>
      <div className="mt-2 flex items-center gap-2">
        <p className="text-[26px] font-semibold leading-none tracking-tight text-ink">{value}</p>
        {demo && <DemoTag />}
      </div>
      {hint && <p className="mt-2 text-xs text-ink-3">{hint}</p>}
    </Card>
  );
}

type Tone = "neutral" | "accent" | "good" | "warning" | "serious" | "critical" | "info" | "violet";
const toneClass: Record<Tone, string> = {
  neutral: "bg-surface-2 text-ink-2 border-line",
  accent: "bg-accent-soft text-accent-ink border-transparent",
  good: "bg-good-soft text-good-ink border-transparent",
  warning: "bg-warning-soft text-warning-ink border-transparent",
  serious: "bg-serious-soft text-serious-ink border-transparent",
  critical: "bg-critical-soft text-critical-ink border-transparent",
  info: "bg-info-soft text-info-ink border-transparent",
  violet: "bg-violet-soft text-violet-ink border-transparent",
};

export function Badge({ tone = "neutral", icon, children, title }: { tone?: Tone; icon?: ReactNode; children: ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className={clsx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4",
        toneClass[tone],
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function DemoTag() {
  return (
    <span
      title="Fictional demo data — not real market or sales data"
      className="inline-flex items-center rounded border border-dashed border-accent px-1.5 text-[10px] font-semibold uppercase tracking-wider text-accent-ink"
    >
      Demo
    </span>
  );
}

const EVIDENCE: Record<string, { label: string; tone: Tone; icon: ReactNode; help: string }> = {
  verified: { label: "Verified", tone: "good", icon: <BadgeCheck className="size-3" />, help: "From an official API" },
  observed: { label: "Observed", tone: "info", icon: <Eye className="size-3" />, help: "A public signal we observed" },
  estimated: { label: "Estimate", tone: "warning", icon: <Calculator className="size-3" />, help: "Calculated by us from other data" },
  ai_inference: { label: "AI inference", tone: "violet", icon: <Sparkles className="size-3" />, help: "An interpretation made by AI" },
  unavailable: { label: "Unavailable", tone: "neutral", icon: <CircleHelp className="size-3" />, help: "No data — not guessed" },
};

export function EvidenceBadge({ type }: { type: string }) {
  const e = EVIDENCE[type] ?? EVIDENCE.unavailable;
  return (
    <Badge tone={e.tone} icon={e.icon} title={e.help}>
      {e.label}
    </Badge>
  );
}

const CLASSIFICATION: Record<string, { label: string; tone: Tone; icon: ReactNode }> = {
  excellent: { label: "Excellent opportunity", tone: "good", icon: <Flame className="size-3" /> },
  promising: { label: "Promising", tone: "info", icon: <ArrowUpRight className="size-3" /> },
  needs_research: { label: "Needs more research", tone: "warning", icon: <CircleHelp className="size-3" /> },
  highly_competitive: { label: "Highly competitive", tone: "serious", icon: <AlertTriangle className="size-3" /> },
  declining: { label: "Declining trend", tone: "serious", icon: <TrendingDown className="size-3" /> },
  not_recommended: { label: "Not recommended", tone: "critical", icon: <Ban className="size-3" /> },
};

export function ClassificationBadge({ value }: { value: string | null }) {
  const c = value ? CLASSIFICATION[value] : undefined;
  if (!c) return <Badge icon={<CircleDot className="size-3" />}>Not scored</Badge>;
  return (
    <Badge tone={c.tone} icon={c.icon}>
      {c.label}
    </Badge>
  );
}

export function DirectionPill({ direction }: { direction: string }) {
  if (direction === "rising")
    return (
      <Badge tone="good" icon={<ArrowUpRight className="size-3" />}>
        Rising
      </Badge>
    );
  if (direction === "declining")
    return (
      <Badge tone="critical" icon={<ArrowDownRight className="size-3" />}>
        Declining
      </Badge>
    );
  if (direction === "stable")
    return (
      <Badge tone="neutral" icon={<ArrowRight className="size-3" />}>
        Stable
      </Badge>
    );
  return (
    <Badge tone="neutral" icon={<Minus className="size-3" />}>
      Unknown
    </Badge>
  );
}

/** Opportunity score as a ring. Color reflects the band; the number is always shown. */
export function ScoreRing({ score, size = 56 }: { score: number | null; size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const v = score ?? 0;
  const color = score == null ? "var(--line-strong)" : v >= 80 ? "var(--good)" : v >= 65 ? "var(--accent)" : v >= 45 ? "var(--warning)" : "var(--critical)";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={score == null ? "Not scored" : `Score ${v} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="4" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${(v / 100) * c} ${c}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[15px] font-semibold text-ink tabular">{score ?? "—"}</span>
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">{icon}</div>}
      <p className="text-sm font-semibold text-ink">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-ink-2">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const buttonClass = {
  primary:
    "inline-flex items-center justify-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-canvas transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40",
  accent:
    "inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-[#1a1208] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40",
  secondary:
    "inline-flex items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40",
  ghost: "inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-ink-2 hover:bg-surface-2 hover:text-ink",
  danger:
    "inline-flex items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-sm font-medium text-critical-ink transition hover:bg-critical-soft disabled:opacity-40",
};

/** Thin trend line for tables (server-rendered SVG). */
export function Sparkline({ values, width = 96, height = 28, label }: { values: number[]; width?: number; height?: number; label: string }) {
  if (values.length < 2) return <span className="text-xs text-ink-3">—</span>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [2 + (i / (values.length - 1)) * (width - 4), height - 3 - ((v - min) / span) * (height - 6)]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg width={width} height={height} role="img" aria-label={label}>
      <title>{label}</title>
      <path d={d} fill="none" stroke="var(--series-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r="3" fill="var(--series-1)" stroke="var(--surface)" strokeWidth="2" />
    </svg>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
    </div>
  );
}

export const th = "px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3 border-b border-line bg-surface-2/60";
export const td = "px-5 py-3 border-b border-line align-middle";
