import { CheckCircle2, CircleDashed, FlaskConical, Lock, LogOut } from "lucide-react";
import type { Metadata } from "next";
import { Badge, Card, CardHeader, PageHeader, buttonClass } from "@/components/ui";
import { hasDemoData } from "@/lib/data/demo";
import { getEnv } from "@/lib/env";
import { usd } from "@/lib/format";
import { getAutomationSettings } from "@/lib/governance/approvals";
import { ACTION_POLICIES, isAutoApproved, type ActionType } from "@/lib/governance/policy";
import { integrationStatuses } from "@/lib/integrations/status";
import { demoDataAction, logoutAction, saveAutomationAction } from "../actions";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [automation, demo] = await Promise.all([getAutomationSettings(), hasDemoData()]);
  const env = getEnv();
  const integrations = integrationStatuses();
  const entries = Object.entries(ACTION_POLICIES) as [ActionType, (typeof ACTION_POLICIES)[ActionType]][];

  return (
    <>
      <PageHeader eyebrow="Operate" title="Settings" description="Integrations, automation rules, spending limits and demo data." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Integrations"
            subtitle="Keys are stored as server environment variables and never sent to the browser"
          />
          <ul className="divide-y divide-line">
            {integrations.map((i) => (
              <li key={i.id} className="flex items-start gap-3 px-5 py-3.5">
                {i.configured ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-good-ink" />
                ) : (
                  <CircleDashed className="mt-0.5 size-4 shrink-0 text-ink-3" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{i.name}</p>
                    {i.configured ? <Badge tone="good">Connected</Badge> : <Badge>Not connected</Badge>}
                    <Badge>Phase {i.phase}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-2">{i.purpose}</p>
                  <p className="mt-0.5 text-xs text-ink-3">{i.limits}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-5 py-3 text-xs text-ink-3">
            “Connected” means a key is present. Run the Claude Connectivity Check on the Agents page to confirm it actually works.
          </p>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Automation rules" subtitle="Choose which low-risk steps agents may do without asking" />
            <form action={saveAutomationAction}>
              <ul className="divide-y divide-line">
                {entries.map(([key, p]) => (
                  <li key={key} className="flex items-start gap-3 px-5 py-3">
                    {p.locked ? (
                      <Lock className="mt-0.5 size-4 shrink-0 text-ink-3" aria-label="Always requires approval" />
                    ) : (
                      <input
                        type="checkbox"
                        id={`auto-${key}`}
                        name={key}
                        defaultChecked={isAutoApproved(key, automation)}
                        className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
                      />
                    )}
                    <label htmlFor={p.locked ? undefined : `auto-${key}`} className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        {p.label}
                        {p.locked ? <Badge tone="accent">Always asks you</Badge> : <Badge>Automatic when checked</Badge>}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-2">{p.description}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <div className="border-t border-line px-5 py-3">
                <button className={buttonClass.primary}>Save automation rules</button>
              </div>
            </form>
          </Card>

          <Card>
            <CardHeader title="Spending guardrail" />
            <div className="px-5 py-4 text-sm text-ink-2">
              AI calls stop for the day once estimated spend reaches <strong className="text-ink">{usd(env.DAILY_AI_BUDGET_USD)}</strong>{" "}
              (UTC). Change it with the <code className="rounded bg-surface-2 px-1 text-xs">DAILY_AI_BUDGET_USD</code> environment variable.
              Current model: <code className="rounded bg-surface-2 px-1 text-xs">{env.CLAUDE_MODEL}</code>.
            </div>
          </Card>

          <Card>
            <div id="demo" className="scroll-mt-20" />
            <CardHeader title="Demo data" subtitle="Fictional examples to preview the dashboard. Always labelled DEMO." />
            <div className="flex flex-wrap items-center gap-3 px-5 py-4">
              <FlaskConical className="size-4 text-accent-ink" />
              <span className="flex-1 text-sm text-ink-2">{demo ? "Demo data is currently loaded." : "No demo data loaded."}</span>
              <form action={demoDataAction} className="flex gap-2">
                {demo ? (
                  <button name="op" value="clear" className={buttonClass.danger}>
                    Remove demo data
                  </button>
                ) : (
                  <button name="op" value="seed" className={buttonClass.secondary}>
                    Load demo data
                  </button>
                )}
              </form>
            </div>
          </Card>

          <Card>
            <CardHeader title="Account" subtitle={`Signed in as ${env.OWNER_EMAIL}`} />
            <form action={logoutAction} className="px-5 py-4">
              <button className={buttonClass.secondary}>
                <LogOut className="size-4" /> Sign out
              </button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
