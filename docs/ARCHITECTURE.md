# Architecture

## Overview

```
 Browser (you)                     Scheduler (GitHub Actions, Phase 6)
     │  HTTPS, session cookie              │  POST /api/agents/run + CRON_SECRET
     ▼                                     ▼
 ┌──────────────────── Next.js app (Netlify) ─────────────────────┐
 │ proxy.ts ─ blocks signed-out requests                            │
 │ Pages (server-rendered) ─ dashboard, read from the database      │
 │ Server actions ─ approve/reject, run agent, settings             │
 │ Agent runner ─ retries, locks, logs, cost tracking, cooldowns    │
 │   ├── Agents (research, scoring, design, listing, sales…)        │
 │   ├── AI client ─ Claude (structured output, budget guard)       │
 │   └── Integrations ─ Etsy, Printify, Gemini, trend sources       │
 └──────────────────────────────┬──────────────────────────────────┘
                                ▼
                  PostgreSQL (Neon) via Drizzle ORM
```

All API keys stay on the server. The browser only ever receives rendered pages.

## Technology choices

| Piece | Choice | Why |
|---|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript | Your preferred stack; one codebase for UI and server logic |
| Styling | Tailwind CSS 4 with brand tokens | Consistent design, light and dark mode |
| Database | PostgreSQL on Neon, Drizzle ORM | Free tier, serverless, point-in-time restore; typed queries and reviewed SQL migrations |
| Auth | Single-owner email + password; scrypt hash, signed HTTP-only session cookie, rate-limited login | Secure without a paid auth service. Can be replaced with a provider later if you add team members. |
| Reasoning | Anthropic Claude (`claude-opus-5-5` by default, configurable) | Agent reasoning, research synthesis, explanations, listing copy |
| Images | Google Gemini (Phase 3) | Your requested image model |
| Hosting | Netlify | Free tier, deploys from GitHub |
| Scheduling | GitHub Actions cron calling the agent API (Phase 6) | Free; avoids serverless time limits for long research runs |

**Cache Components is turned off** on purpose. Every dashboard page renders fresh from the database, which is simpler and always current for a one-person operations console.

## Agents

Each agent is one file in `src/lib/agents/definitions/` and one line in `src/lib/agents/registry.ts`. The dashboard, command line, API and scheduler pick it up automatically.

The agents are **code-orchestrated workflows**: our code decides the steps (fetch Etsy data → store snapshots → ask Claude to analyse → validate → save), and Claude handles the reasoning steps with **structured output** (every response is validated against a schema before we use it). This keeps behaviour predictable, testable and cheap. Anthropic also offers hosted "Managed Agents" for open-ended agents; they can be added later for tasks that need free-form exploration, but they add runtime costs and aren't needed for these pipelines.

Every run goes through `runAgent()`, which provides:

- **Run records and logs**: `agent_runs` and `agent_events`, visible at Agents → run.
- **Retries** with exponential backoff for temporary failures (rate limits, network, malformed AI output). Configuration problems (missing key) and refusals are not retried.
- **One live run per agent**: a second run is skipped instead of duplicating work. A run stuck for more than 30 minutes stops blocking.
- **Cost tracking**: every Claude/Gemini call is written to `ai_usage` with its estimated cost and added to its run.
- **Daily budget guard**: AI calls stop for the day at `DAILY_AI_BUDGET_USD`.
- **Research cooldowns**: `ctx.cooldown` lets an agent skip subjects it researched recently, unless something changed.
- **Approvals**: `ctx.requestApproval()` queues publishing or spending actions for you.

## Data honesty

- Every research fact has an `evidence_type`: **verified** (official API), **observed** (public signal), **estimated** (our calculation), or **AI inference**. The UI shows this as a badge.
- Missing numbers are stored as `null` and shown as "unavailable". They are never filled in with guesses. Opportunity scores list missing factors and lower their confidence.
- Review counts and favorites are labelled as engagement, never as sales. Shop sales totals are shown only when Etsy reports them.
- Every business table has `is_demo`. Demo data is fictional, labelled DEMO everywhere, shows a banner, and can be removed with one click without touching real rows (covered by tests).

## Approvals and financial controls

`src/lib/governance/policy.ts` defines every action type. These are **locked**: they always need your approval and cannot be switched to automatic from Settings:

publish a listing · order a sample · activate ads · raise an ad budget · add a paid subscription · other significant financial changes · delete a published product.

Low-risk steps (generating design concepts, creating free Printify drafts, writing listing drafts) are automatic by default and can be switched off in Settings.

## Security

- Secrets live only in environment variables; `src/lib/env.ts` validates them at startup.
- Session: HS256-signed JWT in an HTTP-only, SameSite=Lax cookie (Secure in production), 7-day expiry.
- Every page, server action and API route checks the session (`requireOwner()`), not just the proxy.
- Login is limited to 5 failures per 15 minutes per address; addresses are stored only as salted hashes.
- Security headers: frame denial, no MIME sniffing, strict referrer, restricted permissions.
- The scheduler endpoint uses a constant-time comparison of `CRON_SECRET`.

## Database and migrations

- The schema is in `src/lib/db/schema.ts`. Changes go through `npm run db:generate`, which writes a reviewable SQL file to `drizzle/`, and `npm run db:migrate`, which applies it.
- Netlify runs migrations before each deploy. Migrations add to the schema; anything destructive is reviewed by hand first.
- Backups: Neon keeps a point-in-time restore history (the length depends on your plan). A scheduled `pg_dump` backup to private storage is part of Phase 6.

## Extending

- **New research source**: add a connector in `src/lib/integrations/`, give its observations a `source` name and an `evidence_type`.
- **New AI model**: set `CLAUDE_MODEL`, or add a provider beside `src/lib/ai/claude.ts` and its prices in `pricing.ts`.
- **New print provider**: products have a `provider` column; add a provider module with the same interface as Printify (Phase 4).
