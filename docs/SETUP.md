# Setup guide

No coding experience needed. Do the steps in order. Each says what it costs.

## 1. Database: Neon (free)

1. Go to **neon.tech** and sign up (GitHub sign-in is easiest).
2. Create a project named `lantern-and-loom`. Pick the region closest to you, for example US East.
3. Click **Connect**, turn on **Connection pooling**, and copy the connection string. It starts with `postgres://`.
4. Keep it private. It is your `DATABASE_URL`.

## 2. Your sign-in password

On any computer with Node.js 22 and this repository checked out:

```bash
npm install
npm run auth:hash-password
```

Type a password of 12 or more characters. Copy the `OWNER_PASSWORD_HASH=...` line it prints. Only this scrambled version is stored; your password itself is never saved anywhere.

Then create a session secret:

```bash
openssl rand -base64 48
```

That output is your `SESSION_SECRET`.

## 3. Hosting: Netlify (free tier)

1. Go to **netlify.com**, sign up with GitHub, and choose **Add new site → Import an existing project**.
2. Pick the `print-on-demandeggy` repository and the branch to deploy.
3. Before deploying, open **Site configuration → Environment variables** and add:
   - `DATABASE_URL`: from step 1
   - `SESSION_SECRET`: from step 2
   - `OWNER_EMAIL`: the email you'll sign in with
   - `OWNER_PASSWORD_HASH`: from step 2
4. Deploy. Netlify sets up the database tables automatically during the build.
5. Open the site, sign in, and click **Run health check** on the Overview page.

## 4. Claude API key (pay-as-you-go)

1. Go to **console.anthropic.com**, sign up, and add a payment method. A monthly spend limit can be set under Billing.
2. **API Keys → Create key.** Copy it; it is shown only once.
3. In Netlify, add `ANTHROPIC_API_KEY` with that value, then redeploy (**Deploys → Trigger deploy**).
4. In the app, go to **Agents → Claude Connectivity Check → Run now**. It costs well under one cent and confirms everything works.

The app also stops AI calls for the day once `DAILY_AI_BUDGET_USD` (default 5 US dollars) is reached.

## Later phases (no action needed yet)

| When | Account | What you'll do | Cost |
|---|---|---|---|
| Before Phase 2 | **Etsy shop** | Etsy only issues API keys to accounts with an **active shop**. Opening one requires shop details, billing info and a first listing. | 0.20 USD listing fee; Etsy may charge a one-time setup fee in some regions |
| Phase 2 | **Etsy developer app** (etsy.com/developers) | Once the shop is active, register an app as the developer of your own tool. Approval can take days to weeks. | Free |
| Phase 2 (optional) | Pinterest developer app, Reddit app | Apply for API access | Free; commercial approval required |
| Phase 3 | **Google AI Studio** (aistudio.google.com) | Create a Gemini API key with billing enabled | Per image |
| Phase 4 | **Printify** | Sign up, connect your Etsy shop, create a Personal Access Token (My profile → Connections) | Free plan |
| Phase 6 | GitHub repository secret | Add `CRON_SECRET` and the site URL for scheduled runs | Free |

I'll give exact click-by-click steps for each when we get there.

## Local development (optional)

You only need this to run the app on your own computer:

1. Install **Node.js 22** (nodejs.org) and **PostgreSQL 16**, or use a second Neon database as your dev database.
2. Copy `.env.example` to `.env.local` and fill in the required values.
3. Run `npm run db:migrate`, then `npm run dev`, and open http://localhost:3000.
