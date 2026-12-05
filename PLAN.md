# EgyHardware — Project Plan

## Overview
A search aggregator for PC hardware (new + used) in Egypt. User searches "RTX 3060", "رام 16 جيجا DDR4", "لاب توب i7 مستعمل" and gets one unified, filterable, sortable list of listings from Egyptian stores and classifieds, prices in EGP, with links to the original listing.

**Tech stack:** monorepo `/apps/web`, `/apps/scraper`, `/packages/shared`. Next.js App Router + TypeScript + Tailwind + shadcn/ui. Postgres (Supabase) + Drizzle ORM, FTS + pg_trgm (Arabic + English). Scraper: Cheerio, Playwright only when unavoidable, runs via GitHub Actions (every 3-6h), Docker-ready for VPS. Config via `.env` + `.env.example`, no secrets in repo.

**Architecture:** connector pattern — one file per source in `/apps/scraper/src/connectors`, all errors isolated, retry with backoff, structured logging.

## Phase breakdown

### Phase 1 — Foundation (this plan)
1. Monorepo setup (pnpm workspaces): `apps/web`, `apps/scraper`, `packages/shared`.
2. DB schema (Drizzle): `sources`, `listings`, `price_history`, `products`, `saved_searches`/`alerts`, `scrape_runs`.
3. Normalization package with tests (50+ real Arabic titles/prices): Arabic-Indic digits, "ألف"/"k"/"ج.م"/"جنيه", condition keywords, category/brand/model extraction, synonym dictionary, Arabic+English city normalization.
4. UI skeleton with shadcn/ui: RTL Arabic-first, dark mode, i18n toggle, home page (search box, category chips, latest deals), results page mock data, disclaimer banner ("prices change fast...").
5. Lint (ESlint), typecheck (tsc), tests (Vitest), `.env.example` + README skeleton.
6. Commit Phase 1.

### Phase 2 — Stores + crawl + search API
1. Verify sources alive/scrapable (Jumia Egypt, Amazon.eg, Noon, B.TECH, 2B, Compume, Sigma, El Nekhely, Dream2000, Tradeline, Raya Shop, Egypt Laptop); drop dead ones.
2. 3-4 store connectors following the connector pattern (Cheerio-first, rate limit per domain, conditional requests, backoff).
3. Scheduled crawl entry point + `scrape_runs` tracking.
4. API routes: `GET /api/search`, `GET /api/products/:id`, `POST /api/ingest` (API key), `GET /api/health`.
5. Results page with real filters/sort, grouped duplicates, source/condition badges, relative time, links out in new tab.
6. Commit Phase 2.

### Phase 3 — Dubizzle + Facebook + dedup + deal score + price history
1. Dubizzle connector (graceful deep-link degrade if blocked/challenged → "limited" flag in health dashboard; never bypass anti-bot).
2. Facebook Marketplace deep-link connector (city-based URLs, "Search on Facebook Marketplace" button).
3. Dedup pipeline (fuzzy match on normalized model + price + source + city), stale/removed marking.
4. Deal score (price vs median per normalized model + condition; flag good deal / suspicious scam).
5. Price history chart on product page (min/median/max new vs used).
6. Commit Phase 3.

### Phase 4 — Alerts + admin + extension + deploy
1. Saved searches + alerts (email via Resend/SendGrid, Telegram bot).
2. `/admin` protected page: source health, manual "run now", enable/disable switch.
3. Optional Chrome/Edge MV3 extension (Phase 3 optional part): owner sends visible Marketplace listings to authenticated `/api/ingest`. README risk note.
4. Polish: Vercel deploy, GitHub Actions scheduled job, Dockerfile for VPS, Arabic+English README, legal/ToS notes.
5. Commit Phase 4.

## Polite scraping rules (mandatory, all phases)
- Respect `robots.txt`; skip disallowed paths.
- Rate limit per domain, realistic identifying UA, caching, ETag/If-Modified-Since, exponential backoff.
- Never hammer sites on user searches: serve from DB first; live refresh cached 15 min TTL max.
- No stored credentials, no automated logins, no headless Facebook scraping.

## Connector interface (`/packages/shared/src/connectors.ts`)
```ts
export interface SourceConnector {
  id: string; name: string;
  type: 'store' | 'classified' | 'social';
  condition: 'new' | 'used' | 'mixed';
  rateLimitMs: number;
  search(query: string, opts?): Promise<RawListing[]>;
  crawl?(category: Category): AsyncIterable<RawListing>;
  buildDeepLink?(query: string, city?: string): string;
}
```

## Initial sources (verify, drop dead, add active Egyptian ones)
Stores (new): Amazon.eg, Noon Egypt, Jumia Egypt, B.TECH, 2B, Compume, Sigma Computer, El Nekhely, Dream2000, Tradeline, Raya Shop, Egypt Laptop.
Classifieds (used): Dubizzle Egypt.
Social: Facebook Marketplace (deep-link only, phase 1).

## i18n / RTL
Arabic default, RTL by default, English toggle, dark mode, mobile-first.

## Commit rule
After each phase: lint → typecheck → tests → commit with clear message → short summary → wait/continue.

---

## Phase 1 task list (detailed)

### P1-1 Monorepo scaffolding
- [ ] `pnpm init` root, `pnpm-workspace.yaml` with `apps/*`, `packages/*`
- [ ] `apps/web`: Next.js 14+ App Router, TS, Tailwind, shadcn/ui init, `next-i18next` or similar for i18n
- [ ] `apps/scraper`: Node + TS + tsx/ts-node, cheerio, dotenv, pino (structured logging)
- [ ] `packages/shared`: TS library exporting types, normalization functions, connector interface
- [ ] Root scripts: `lint`, `typecheck`, `test`, `dev`, `build`

### P1-2 Environment config
- [ ] Root `.env.example` (DATABASE_URL, SCRAPER_API_KEY, ALERT_TELEGRAM_BOT_TOKEN, etc., no real secrets)
- [ ] `.gitignore` excluding `.env*`, `node_modules`, `.next`, `dist`, `*.log`
- [ ] Config loader in `packages/shared` validating required env at startup

### P1-3 DB schema (Drizzle)
- [ ] `packages/shared/src/db/schema.ts`:
  - `sources(id, name, slug, type, condition, rate_limit_ms, enabled, last_success_at, last_failure_at, failure_count, listing_count, status, updated_at)`
  - `listings(id, source_id, external_id, url, title, category, brand, model, specs, price_egp, condition, city, thumbnail_url, first_seen, last_seen, is_active, product_id, created_at)`
  - `price_history(id, product_id, price_egp, condition, recorded_at)`
  - `products(id, name, category, brand, model, min_price, median_price, max_price, updated_at)`
  - `saved_searches(id, user_id, query, filters, max_price, notify_via, created_at)`
  - `scrape_runs(id, source_id, status, started_at, finished_at, listings_seen, listings_new, errors)`
- [ ] Drizzle config + migration folder
- [ ] Supabase Postgres connection note (local Docker fallback for dev)

### P1-4 Normalization pipeline (`packages/shared/src/normalize.ts`)
- [ ] Arabic-Indic digit conversion (٠-٩ → 0-9)
- [ ] Price parsing: "ألف", "k"/"K", "EGP", "ج.م", "جنيه", "call for price" / "السعر upon request" → null
- [ ] Condition detection: جديد/importer/new, مستعمل/used, كسر زيرو/استيراد/متبرشم → open-box/used/new
- [ ] Category extraction: GPU/كارت شاشة, RAM/رام, HDD/هارد, SSD, CPU/معالج, PSU/باور, motherboard/ماذربورد, Case, Cooling, Monitor, Laptop, Prebuilt PC, Peripherals
- [ ] Brand + model + specs (capacity/speed/gen): "RTX 3060 12GB", "DDR4 3200 16GB"
- [ ] City/governorate normalization (القاهرة, الإسكندرية, الجيزة…)
- [ ] Synonym dictionary for search expansion
- [ ] RawListing → NormalizedListing type transform

### P1-5 Normalization tests (Vitest, real Arabic examples, ≥50)
- [ ] 25+ price parse cases (Arabic-Indic, ألف, k, ج.م, null cases)
- [ ] 25+ title classification cases (category, brand, model, condition, city)
- [ ] Run `pnpm test` in `packages/shared`

### P1-6 UI skeleton (`apps/web`)
- [ ] RTL layout dir, Arabic default, English toggle, dark mode, Tailwind config
- [ ] Home page: hero search box, category chips, "latest deals" mock section
- [ ] Results page (mock data): filters, sort, listing cards linking out (new tab), source/condition badges, relative time Arabic ("منذ 3 ساعات"), disclaimer banner
- [ ] shadcn/ui components: button, input, select, card, badge, dialog, toggle

### P1-7 Quality gates + commit
- [ ] ESLint config root + apps/packages, `pnpm lint` clean
- [ ] `tsc --noEmit` clean across workspaces
- [ ] `pnpm test` green
- [ ] README skeleton (setup, add connector, deploy notes — Arabic + English)
- [ ] Commit: "feat: Phase 1 foundation — monorepo, schema, normalization, UI skeleton"
