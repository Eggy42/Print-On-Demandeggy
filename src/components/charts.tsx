"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const axisTick = { fill: "var(--ink-2)", fontSize: 11 };
const fmtUsd = (v: number) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : Math.round(v)}`;
const fmtDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

type TipEntry = { dataKey?: unknown; name?: unknown; value?: unknown; color?: string };
function TooltipBox({
  active,
  payload,
  label,
  format,
  labelFormat,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TipEntry>;
  label?: unknown;
  format: (v: number) => string;
  labelFormat?: (l: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-ink">{labelFormat ? labelFormat(String(label)) : String(label ?? "")}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center gap-2 text-ink-2">
          <span className="inline-block h-0.5 w-3 rounded" style={{ background: p.color }} />
          {String(p.name)}: <span className="font-semibold text-ink tabular">{format(Number(p.value))}</span>
        </p>
      ))}
    </div>
  );
}

export type WeeklyPoint = { week: string; revenue: number; profit: number };

export function RevenueProfitChart({ data }: { data: WeeklyPoint[] }) {
  return (
    <div>
      <div className="mb-2 flex gap-4 px-1 text-xs text-ink-2" aria-label="Legend">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 rounded bg-[var(--series-1)]" /> Revenue
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 rounded bg-[var(--series-2)]" /> Est. profit
        </span>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="week" tickFormatter={fmtDate} tick={axisTick} axisLine={{ stroke: "var(--axis)" }} tickLine={false} minTickGap={24} />
            <YAxis tickFormatter={fmtUsd} tick={axisTick} axisLine={false} tickLine={false} width={48} />
            <Tooltip
              cursor={{ stroke: "var(--axis)", strokeWidth: 1 }}
              content={(p) => <TooltipBox {...p} format={(v) => `$${v.toFixed(2)}`} labelFormat={(l) => `Week of ${fmtDate(l)}`} />}
            />
            <Line isAnimationActive={false} type="monotone" dataKey="revenue" name="Revenue" stroke="var(--series-1)" strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--surface)" }} />
            <Line isAnimationActive={false} type="monotone" dataKey="profit" name="Est. profit" stroke="var(--series-2)" strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--surface)" }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function SalesByTypeChart({ data }: { data: { type: string; revenue: number; units: number }[] }) {
  return (
    <div style={{ height: Math.max(160, data.length * 44) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }} barCategoryGap={10}>
          <CartesianGrid horizontal={false} stroke="var(--grid)" />
          <XAxis type="number" tickFormatter={fmtUsd} tick={axisTick} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="type" tick={axisTick} axisLine={{ stroke: "var(--axis)" }} tickLine={false} width={86} />
          <Tooltip cursor={{ fill: "var(--surface-2)" }} content={(p) => <TooltipBox {...p} format={(v) => `$${v.toFixed(2)}`} />} />
          <Bar isAnimationActive={false} dataKey="revenue" name="Revenue" fill="var(--series-1)" radius={[0, 4, 4, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ConversionChart({ data }: { data: { week: string; rate: number }[] }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey="week" tickFormatter={fmtDate} tick={axisTick} axisLine={{ stroke: "var(--axis)" }} tickLine={false} minTickGap={24} />
          <YAxis tickFormatter={(v: number) => `${v.toFixed(2)}%`} tick={axisTick} axisLine={false} tickLine={false} width={52} />
          <Tooltip
            cursor={{ stroke: "var(--axis)", strokeWidth: 1 }}
            content={(p) => <TooltipBox {...p} format={(v) => `${v.toFixed(2)}%`} labelFormat={(l) => `Week of ${fmtDate(l)}`} />}
          />
          <Line isAnimationActive={false} type="monotone" dataKey="rate" name="Conversion" stroke="var(--series-1)" strokeWidth={2} dot={{ r: 3, fill: "var(--series-1)", stroke: "var(--surface)", strokeWidth: 2 }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
