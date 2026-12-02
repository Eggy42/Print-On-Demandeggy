/** Lantern & Loom mark: a lantern whose glass is a woven grid. */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#262934" />
      <path d="M26 12h12M32 12v5" stroke="#e8a94b" strokeWidth="3" strokeLinecap="round" />
      <path d="M22 22h20l3 22a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4z" fill="#d9922e" />
      <path d="M24 30h16M23 37h18M22 44h20" stroke="#16181f" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M28 22v26M36 22v26" stroke="#16181f" strokeOpacity=".35" strokeWidth="2" />
    </svg>
  );
}

export function Wordmark({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-tight">
        <span className={`block font-display text-[17px] font-semibold tracking-tight ${tone === "light" ? "text-white" : "text-ink"}`}>
          Lantern <span className="text-accent">&amp;</span> Loom
        </span>
        <span className={`block text-[10.5px] uppercase tracking-[0.14em] ${tone === "light" ? "text-nav-ink" : "text-ink-3"}`}>
          Demand intelligence
        </span>
      </span>
    </span>
  );
}
