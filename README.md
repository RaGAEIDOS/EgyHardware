# EgyHardware — Aggregateur de matériel PC en Égypte / مصر

**EgyHardware** — مصدر واحد لبحث موحّد عن قطع أجهزة الكمبيوتر (جديدة و مستعملة) في مصر.
**EgyHardware** — a unified search aggregator for PC hardware (new AND used) in Egypt.

Users type a query like `RTX 3060`, `رام 16 جيجا DDR4` or `لاب توب i7 مستعمل` and get one unified,
filterable, sortable list of listings from many Egyptian stores and classifieds, with prices in EGP
and a link to the original listing.

> الأسعار تتغير بسرعة، وقد تتغير الأسعار فجأة. تحقق دائماً من العنصر الأصلي قبل الشراء.

## Stack / التقنيات

- Monorepo (npm workspaces): `apps/web`, `apps/scraper`, `packages/shared`
- Web: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, deployed on Vercel
- DB: Postgres (Supabase) + Drizzle ORM, search via Postgres FTS + pg_trgm
- Scraper: Node.js + TypeScript, Cheerio, Playwright only when JS rendering is unavoidable;
  runs as a scheduled GitHub Actions job (every 4h) via `.github/workflows/scrape.yml`,
  written to run later in Docker on a VPS (`apps/scraper/Dockerfile`)

## Phase status / حالة المراحل

- Phase 1 ✅ — monorepo, DB schema, normalization, UI skeleton
- Phase 2 ✅ — store connectors, crawl runner, search/health/product/ingest API
- Phase 3 ✅ — Dubizzle deep-link degrade, Facebook deep-links, dedup, deal score, price history
- Phase 4 ✅ — alerts (email/Telegram), admin dashboard, browser extension, CI/deploy scaffolding

## Getting started / البدء

```bash
cp .env.example .env
# Fill DATABASE_URL and SCRAPER_API_KEY

npm install
npm run dev        # Web on :3000
npm run typecheck
npm run lint
npm run test
```

## Commands / الأوامر

| Command | Description |
| --- | --- |
| `npm run dev` | Start the web app |
| `npm run build` | Build the web app |
| `npm run lint` | ESLint across the monorepo |
| `npm run typecheck` | TypeScript check in all workspaces |
| `npm run test` | Unit tests (Vitest) |

## Phase 4 additions / مراحل الجديدة

### Price alerts / تنبيهات الأسعار

- Saved searches: `GET/POST /api/alerts`
- Evaluation: `evaluateAlerts(listings, savedSearches)` in `@egy/shared`
- Notification channels: Telegram Bot API + Email (Resend-ready)

### Admin dashboard / لوحة الإدارة

- Protected at `/admin` (session cookie `admin_session`, env `ADMIN_SESSION_TOKEN`)
- Source health: `GET /api/sources`; toggle: `PATCH /api/sources/[id]`; run now: `POST /api/sources/[id]/run`

### Browser extension / المتصفح

- Chrome/Edge MV3 extension in `apps/web/public/extension/` (Facebook Marketplace collector)
- Sends visible listings to the authenticated `/api/ingest`

### CI / نشر

- GitHub Actions scheduled scrape: `.github/workflows/scrape.yml` (every 4 hours)
- Scraper Docker image: `apps/scraper/Dockerfile`

## Adding a new source / إضافة مصدر جديد

Add one file in `apps/scraper/src/connectors` implementing `SourceConnector`, register it in
`apps/scraper/src/connectors/index.ts`.

## Legal / ToS / قانوني

- Respect robots.txt and each site's terms; skip disallowed paths.
- No automated logins, no headless Facebook scraping, no stored credentials.
- Facebook Marketplace: deep links only for automated aggregation; extension used by the owner
  while browsing manually, sending only visible listings.

## Disclaimer / تحذير

- Prices change fast and may change at any moment. Always verify the original listing before purchasing.
