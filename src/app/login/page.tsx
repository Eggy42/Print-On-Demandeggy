import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LogoMark } from "@/components/logo";
import { getOwner } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getOwner()) redirect("/");
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-nav p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <LogoMark className="size-10" />
          <span className="font-display text-xl font-semibold">
            Lantern <span className="text-accent">&amp;</span> Loom
          </span>
        </div>
        <div className="max-w-md">
          <p className="font-display text-[40px] font-semibold leading-[1.1] tracking-tight">
            Find what people already buy.
            <span className="block text-accent">Then make it better.</span>
          </p>
          <p className="mt-5 text-[15px] leading-relaxed text-nav-ink">
            Research demand first. Create products second. Invest third. Your agents watch the market around the clock and bring you
            opportunities worth approving.
          </p>
        </div>
        <svg className="pointer-events-none absolute -right-24 -bottom-24 size-[420px] opacity-[0.08]" viewBox="0 0 100 100" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i}>
              <line x1={i * 9} y1="0" x2={i * 9} y2="100" stroke="#e8a94b" strokeWidth="0.6" />
              <line x1="0" y1={i * 9} x2="100" y2={i * 9} stroke="#e8a94b" strokeWidth="0.6" />
            </g>
          ))}
        </svg>
        <p className="text-xs text-nav-ink/60">Private owner console</p>
      </section>
      <section className="flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark className="size-9" />
            <span className="font-display text-lg font-semibold">
              Lantern <span className="text-accent">&amp;</span> Loom
            </span>
          </div>
          <h1 className="font-display text-[28px] font-semibold tracking-tight">Welcome back</h1>
          <p className="mb-6 mt-1 text-sm text-ink-2">Sign in to your intelligence console.</p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
