"use client";

import clsx from "clsx";
import {
  Bell,
  Bot,
  ChartLine,
  ClipboardCheck,
  Flame,
  LayoutDashboard,
  Menu,
  Palette,
  Settings,
  Store,
  Target,
  Telescope,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Wordmark } from "./logo";

const SECTIONS: { title: string; items: { href: string; label: string; icon: ReactNode; badgeKey?: "approvals" }[] }[] = [
  {
    title: "Discover",
    items: [
      { href: "/", label: "Overview", icon: <LayoutDashboard className="size-4" /> },
      { href: "/trends", label: "Trending Now", icon: <Flame className="size-4" /> },
      { href: "/opportunities", label: "Opportunities", icon: <Target className="size-4" /> },
      { href: "/shops", label: "Etsy Shop Intel", icon: <Telescope className="size-4" /> },
    ],
  },
  {
    title: "Create & sell",
    items: [
      { href: "/studio", label: "Design Studio", icon: <Palette className="size-4" /> },
      { href: "/store", label: "Store", icon: <Store className="size-4" /> },
      { href: "/analytics", label: "Analytics", icon: <ChartLine className="size-4" /> },
    ],
  },
  {
    title: "Operate",
    items: [
      { href: "/agents", label: "Agents", icon: <Bot className="size-4" /> },
      { href: "/approvals", label: "Approvals", icon: <ClipboardCheck className="size-4" />, badgeKey: "approvals" },
      { href: "/settings", label: "Settings", icon: <Settings className="size-4" /> },
    ],
  },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({ pendingApprovals, onNavigate }: { pendingApprovals: number; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-6" aria-label="Main">
      {SECTIONS.map((s) => (
        <div key={s.title}>
          <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-nav-ink/60">{s.title}</p>
          <ul className="flex flex-col gap-0.5">
            {s.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition",
                      active ? "bg-nav-active text-nav-ink-strong" : "text-nav-ink hover:bg-nav-active/60 hover:text-nav-ink-strong",
                    )}
                  >
                    <span className={active ? "text-accent" : ""}>{item.icon}</span>
                    <span className="flex-1">{item.label}</span>
                    {item.badgeKey === "approvals" && pendingApprovals > 0 && (
                      <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold text-[#1a1208]">{pendingApprovals}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function Shell({
  children,
  pendingApprovals,
  unreadNotifications,
  ownerEmail,
  demoBanner,
}: {
  children: ReactNode;
  pendingApprovals: number;
  unreadNotifications: number;
  ownerEmail: string;
  demoBanner: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  const bell = (
    <Link
      href="/notifications"
      className="relative flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink"
      aria-label={`Notifications${unreadNotifications ? ` (${unreadNotifications} unread)` : ""}`}
    >
      <Bell className="size-[18px]" />
      {unreadNotifications > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
    </Link>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-nav px-3 py-5 lg:flex">
        <div className="mb-7 px-2">
          <Wordmark />
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavList pendingApprovals={pendingApprovals} />
        </div>
        <p className="truncate px-3 pt-4 text-[11px] text-nav-ink/60" title={ownerEmail}>
          {ownerEmail}
        </p>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-nav px-3 py-5">
            <div className="mb-6 flex items-center justify-between px-2">
              <Wordmark />
              <button onClick={() => setOpen(false)} className="text-nav-ink" aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavList pendingApprovals={pendingApprovals} onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button className="flex size-9 items-center justify-center rounded-lg text-ink lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <div className="lg:hidden">
            <span className="font-display text-[15px] font-semibold">
              Lantern <span className="text-accent">&amp;</span> Loom
            </span>
          </div>
          <div className="ml-auto flex items-center gap-1">{bell}</div>
        </header>
        {demoBanner}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
