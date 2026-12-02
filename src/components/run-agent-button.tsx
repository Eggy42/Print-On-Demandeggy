"use client";

import clsx from "clsx";
import { CheckCircle2, Loader2, Play, XCircle } from "lucide-react";
import { useActionState } from "react";
import { runAgentAction, type ActionState } from "@/app/(dashboard)/actions";
import { buttonClass } from "./ui";

export function RunAgentButton({
  agentId,
  label = "Run now",
  variant = "secondary",
  disabled,
  disabledReason,
}: {
  agentId: string;
  label?: string;
  variant?: "primary" | "secondary" | "accent";
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(runAgentAction, null);
  return (
    <form action={action} className="flex flex-col items-start gap-1.5">
      <input type="hidden" name="agentId" value={agentId} />
      <button type="submit" className={buttonClass[variant]} disabled={disabled || pending} title={disabled ? disabledReason : undefined}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-3.5" />}
        {pending ? "Running…" : label}
      </button>
      {state && !pending && (
        <p role="status" className={clsx("flex max-w-xs items-start gap-1 text-xs", state.ok ? "text-good-ink" : "text-critical-ink")}>
          {state.ok ? <CheckCircle2 className="mt-px size-3.5 shrink-0" /> : <XCircle className="mt-px size-3.5 shrink-0" />}
          <span>{state.message}</span>
        </p>
      )}
    </form>
  );
}
