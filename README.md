# Lantern & Loom

**Demand-first print-on-demand intelligence.** A private platform where AI agents research what is already selling on Etsy and across the web, score the opportunities, design original products, prepare listings, and learn from real sales. You approve anything that publishes or spends money.

> Research demand first. Create products second. Invest in products third.

## Status

| Phase | What it delivers | Status |
|---|---|---|
| 1. Foundation | App, database, secure sign-in, dashboard, agent framework, approvals, cost tracking | ✅ Built and tested |
| 2. Trend intelligence | Etsy research, competitor profiles, trend sources, opportunity scoring | Next |
| 3. AI creative studio | Gemini artwork, design library, print checks | Planned |
| 4. Products & listings | Printify products, costs and margins, Etsy listing drafts, publishing on approval | Planned |
| 5. Performance intelligence | Real sales, profit, analytics, daily report | Planned |
| 6. Automation | Schedules, notifications, monitoring | Planned |

## Quick start (local development)

```bash
npm install
cp .env.example .env.local        # then fill in the required values
npm run auth:hash-password        # creates OWNER_PASSWORD_HASH
npm run db:migrate
npm run dev                       # http://localhost:3000
```

Optional: `npm run demo:seed` loads clearly labelled **fictional** demo data so you can see a full dashboard; `npm run demo:clear` removes it.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Run the app locally |
| `npm run build` / `npm start` | Production build / serve |
| `npm test` | Unit and database tests (needs a Postgres test database) |
| `npm run test:e2e` | Browser tests against the built app |
| `npm run typecheck`, `npm run lint` | Static checks |
| `npm run db:generate` | Create a migration after editing `src/lib/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run agent -- --list` | List agents; `npm run agent -- system-check` runs one |

## Documentation

- [docs/SETUP.md](docs/SETUP.md) — step-by-step account and deployment setup (no coding experience needed)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — how the system is built and why
- [docs/PLAN.md](docs/PLAN.md) — integrations and their limits, costs, milestones, risks
