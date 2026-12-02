import clsx from "clsx";
import { AlertTriangle, Bell, ClipboardCheck, FileText, Info, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card, DemoTag, EmptyState, PageHeader, buttonClass } from "@/components/ui";
import { getNotifications } from "@/lib/data/queries";
import { relTime } from "@/lib/format";
import { markNotificationsReadAction } from "../actions";

export const metadata: Metadata = { title: "Notifications" };

const ICON = {
  discovery: <Sparkles className="size-4 text-accent-ink" />,
  approval: <ClipboardCheck className="size-4 text-info-ink" />,
  report: <FileText className="size-4 text-ink-2" />,
  alert: <AlertTriangle className="size-4 text-critical-ink" />,
  system: <Info className="size-4 text-ink-2" />,
};

export default async function NotificationsPage() {
  const { rows, unread } = await getNotifications();
  return (
    <>
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Important discoveries, approval requests, reports and failures."
        actions={
          unread > 0 ? (
            <form action={markNotificationsReadAction}>
              <button className={buttonClass.secondary}>Mark all as read</button>
            </form>
          ) : undefined
        }
      />
      <Card>
        {rows.length === 0 ? (
          <EmptyState icon={<Bell className="size-5" />} title="You're all caught up" />
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((n) => {
              const body = (
                <div className={clsx("flex gap-3 px-5 py-3.5", !n.readAt && "bg-accent-soft/40")}>
                  <div className="mt-0.5">{ICON[n.kind]}</div>
                  <div className="min-w-0 flex-1">
                    <p className={clsx("flex items-center gap-1.5 text-sm", !n.readAt ? "font-semibold" : "font-medium")}>
                      {n.title} {n.isDemo && <DemoTag />}
                    </p>
                    {n.body && <p className="mt-0.5 text-sm text-ink-2">{n.body}</p>}
                    <p className="mt-0.5 text-xs text-ink-3">{relTime(n.createdAt)}</p>
                  </div>
                </div>
              );
              return <li key={n.id}>{n.link ? <Link href={n.link} className="block hover:bg-surface-2">{body}</Link> : body}</li>;
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
