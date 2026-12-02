import { count, eq, isNull } from "drizzle-orm";
import { FlaskConical } from "lucide-react";
import Link from "next/link";
import { Shell } from "@/components/nav";
import { requireOwner } from "@/lib/auth/session";
import { hasDemoData } from "@/lib/data/demo";
import { db } from "@/lib/db";
import { approvals, notifications } from "@/lib/db/schema";

export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  const owner = await requireOwner();
  const [[pending], [unread], demo] = await Promise.all([
    db.select({ n: count() }).from(approvals).where(eq(approvals.status, "pending")),
    db.select({ n: count() }).from(notifications).where(isNull(notifications.readAt)),
    hasDemoData(),
  ]);

  const demoBanner = demo ? (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-dashed border-accent bg-accent-soft px-4 py-2 text-[13px] text-accent-ink sm:px-6 lg:px-8">
      <FlaskConical className="size-4 shrink-0" />
      <span>
        <strong>Demo data is loaded.</strong> Rows marked DEMO are fictional examples, not real market or sales data.
      </span>
      <Link href="/settings#demo" className="font-semibold underline underline-offset-2">
        Remove demo data
      </Link>
    </div>
  ) : null;

  return (
    <Shell pendingApprovals={pending?.n ?? 0} unreadNotifications={unread?.n ?? 0} ownerEmail={owner.sub} demoBanner={demoBanner}>
      {children}
    </Shell>
  );
}
