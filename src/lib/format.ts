export function money(cents: number | null | undefined, opts: { compact?: boolean } = {}) {
  if (cents == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: opts.compact ? "compact" : "standard",
    maximumFractionDigits: opts.compact ? 1 : 2,
  }).format(cents / 100);
}

export function usd(amount: number | null | undefined, digits = 2) {
  if (amount == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

export function num(n: number | null | undefined, opts: { compact?: boolean } = {}) {
  if (n == null) return "—";
  return new Intl.NumberFormat("en-US", { notation: opts.compact ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);
}

export function pct(n: number | null | undefined, digits = 0) {
  if (n == null) return "—";
  return `${n.toFixed(digits)}%`;
}

export function relTime(date: Date | null | undefined, now = Date.now()) {
  if (!date) return "never";
  const s = Math.round((now - date.getTime()) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function shortDate(date: Date | null | undefined) {
  if (!date) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
