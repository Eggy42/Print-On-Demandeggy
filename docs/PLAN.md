# Plan: integrations, costs, milestones, risks

Last reviewed December 2026. Items marked **(verify)** are checked against the provider's current documentation when that phase starts. APIs and prices change, and I won't build on assumptions.

## 1. Integrations: what official APIs can and cannot do

| Integration | Access | What we can do | Limits / what we can't do |
|---|---|---|---|
| **Etsy Open API v3** | Register a developer app; approval needed for full access. OAuth 2 for your own shop. | Search active public listings by keyword; read public shop info, shop listings and public reviews; read listing prices, tags, favorites counts (where returned); create and update *your own* draft listings; read *your own* orders and receipts. | **No sales numbers for other shops' listings. Bestseller badges are not in the API.** Shop-level totals only where Etsy returns them (verify). Rate limits (on the order of 10 requests/second and 10,000/day by default; verify). Etsy's API terms restrict how long data may be cached and how it may be used. I'll review the current terms before Phase 2 and design retention around them. **No scraping of Etsy pages.** |
| **Printify API** | Free personal access token | Catalog (blank products, print providers, variants, costs, shipping), upload artwork, create products, get mockup images, publish to your connected Etsy shop, read orders. | Mockups are Printify's standard ones. Publishing goes through Printify's Etsy connection. |
| **Anthropic Claude** | API key, pay-as-you-go | Reasoning, analysis, scoring explanations, listing copy; **web search tool** for permitted public research (news, blogs, public trend reports). | Paid per token and per search. Web results are public pages only. |
| **Google Gemini (images)** | API key with billing | Generate and edit original images. | Native output is roughly 1–4K pixels, **below the ~4500×5400 px recommended for apparel prints**, and has no transparent background. Needs upscaling and background removal (Phase 3 decides how). |
| **Google Trends** | No general public API. Google has an alpha Trends API with limited access (verify). | Relative interest if access is granted. | Unofficial scraping libraries violate Google's terms, so we won't use them. Fallback: Claude web research plus manual CSV import from trends.google.com. |
| **Pinterest Trends** | Pinterest developer app (approval) | Top trending keywords by region (verify endpoint availability for our app tier). | Approval not guaranteed. |
| **Reddit** | Reddit API app | Subreddit posts and comments as interest signals. | Commercial use requires Reddit's approval and may be paid. |
| **TikTok / Instagram** | TikTok's Research API is for academic researchers; Instagram hashtag search needs a Business account with tight limits. | Very little through official channels. | Treated as **unavailable**. Claude web research can find public articles *about* TikTok/Instagram trends, labelled as observed or AI inference. |
| **Shopify** (later) | Admin API, free with a Shopify plan | Products, orders, analytics. | Shopify plan cost when you choose to expand. |

## 2. Costs (realistic estimates)

**Development.** I write and test the code, so there are no developer fees. Real API calls made while building and testing should total under about 10 US dollars, and each one is tracked in the app.

**Monthly operating costs**, at a starting volume of daily research and about 10 validated opportunities a week:

| Item | Estimate / month | Notes |
|---|---|---|
| Netlify hosting | 0 | Free tier is enough to start |
| Neon database | 0 | Free tier (0.5 GB) is enough for research history at first |
| GitHub + scheduled jobs | 0 | Free minutes are enough |
| Claude API | ~30–110 USD | Mostly the daily research and scoring runs. Hard-capped by `DAILY_AI_BUDGET_USD`. The cheaper Sonnet model for bulk steps would roughly halve this; that's your call. |
| Gemini images | ~10–90 USD | Depends on model and resolution: roughly 4 to 24 cents per image, 200–400 images (verify at Phase 3) |
| Etsy fees | Per sale | 0.20 USD per listing, 6.5% transaction fee, payment processing (~3% + 0.25 USD in the US); possibly a one-time shop setup fee |
| Printify | 0 | Free plan. Premium (~25–30 USD) only when volume justifies it, and only with your approval |
| Product samples | ~15–35 USD each | Optional, approval-gated |
| **Total before sales** | **~40–200 USD** | Mostly AI usage, which you control |

## 3. Milestones

| # | Milestone | Done when |
|---|---|---|
| 1 | **Foundation** ✅ | App, database, sign-in, dashboard, agent framework, approvals, cost tracking: built, tested and deployed to Netlify |
| 2a | Etsy connector | Approved Etsy app; daily snapshots of tracked keywords, listings and shops stored with history |
| 2b | Trend connectors | Claude web research plus any approved sources (Pinterest, Reddit, Trends CSV import) record observations |
| 2c | Competitor profiles | Shop profiles with catalog focus, price bands, review themes, gaps |
| 2d | Opportunity scoring | Transparent 0–100 score from documented factors, written explanation, missing-data handling; tested on real data |
| 3 | Creative studio | Gemini concepts per opportunity, print-ready files (upscaled, transparent), design library, IP-risk check, approval |
| 4 | Products & listings | Printify products with real costs, margins and mockups; Etsy drafts; publishing only after approval |
| 5 | Performance | Real orders and listing stats, profit after all fees, analytics, daily report, feedback into scoring |
| 6 | Automation | Scheduled runs, email/push notifications, backups, monitoring, per-agent cost reports |

Phase 2 comes next and gets the most care, because the quality of the research decides everything after it.

## 4. Main risks and how we handle them

| Risk | Impact | Mitigation |
|---|---|---|
| **Etsy API approval delayed or limited** (requires an active shop first) | Phase 2 research is thinner | Open the shop first, then apply; build the connector against the official docs; meanwhile use Claude web research and labelled manual imports |
| **No real sales data for competitors** | Can't know exactly what sells | Combine observable signals (review velocity, favorites, listing age, price) and label them as signals, never as sales. Our own sales data (Phase 5) becomes the strongest signal. |
| **Intellectual property / trademark** | Etsy takedowns can suspend a shop | IP-risk factor in scoring; block lists for brands, characters, celebrities; AI check of phrases; manual trademark search link (USPTO) before approval; never copy competitor art |
| **Print quality of AI art** | Blurry prints, returns | Resolution checks, upscaling, transparent PNG export, sample orders before scaling a product (approval-gated) |
| **Etsy policies on AI and production partners** | Listing removal | Listing templates disclose the production partner (Printify) and follow Etsy's current creativity and AI-disclosure rules (verify at Phase 4) |
| **AI cost creep** | Surprise bills | Daily budget cap, per-run cost tracking, research cooldowns, provider-side spend limits |
| **AI mistakes or invented numbers** | Bad decisions | Structured outputs, evidence labels, nulls instead of guesses, explanations you can audit, your approval before anything goes live |
| **Serverless time limits** | Long research runs cut off | Long runs execute in GitHub Actions (up to hours), not in web requests |
| **Public repository** | Your strategy and code are visible to anyone | Recommend making the repository private (GitHub → Settings → Danger Zone → Change visibility) |
| **Data loss** | Lost research history | Neon point-in-time restore plus scheduled exports (Phase 6); migrations reviewed before applying |
