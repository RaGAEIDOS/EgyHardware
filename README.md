# EgyHardware

**EgyHardware** — a search aggregator for PC hardware (new AND used) in Egypt.

Users type a query like `RTX 3060`, `رام 16 جيجا DDR4` or `لاب توب i7 مستعمل` and get one
unified, filterable, sortable list of listings from many Egyptian stores and classifieds,
with prices in EGP and a link to the original listing.

> أسعار الأسعار تتغير بسرعة... — prices change fast, always check the original listing.

## Tech stack

- **Monorepo:** npm workspaces — `apps/web`, `apps/scraper`, `packages/shared`
- **Web:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, deployed on Vercel
- **DB:** Postgres (Supabase) + Drizzle ORM, search via Postgres FTS + pg_trgm
- **Scraper:** Node.js + TypeScript, Cheerio, Playwright only when JS rendering is unavoidable;
  runs as a scheduled GitHub Actions job (every 3-6h), written to run later in Docker on a VPS

## Phase 1 status

Phase 1 delivers the foundation:

1. Monorepo scaffolding (`apps/web`, `apps/scraper`, `packages/shared`)
2. DB schema (Drizzle) for sources / listings / price_history / products / saved_searches / scrape_runs
3. Normalization package with tests (Arabic + English)
4. Web UI skeleton (RTL Arabic-first, dark mode, i18n, home + results pages, mock data)

## Getting started

```bash
cp .env.example .env
# fill DATABASE_URL and SCRAPER_API_KEY

npm install
npm run dev        # web on :3000
npm run typecheck
npm run lint
npm run test
```

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the web app |
| `npm run build` | Build the web app |
| `npm run lint` | ESLint across the monorepo |
| `npm run typecheck` | TypeScript check in all workspaces |
| `npm run test` | Unit tests (Vitest) |

## Roadmap

- Phase 2: store connectors, scheduled crawl, search API, results page
- Phase 3: Dubizzle, Facebook deep-links, dedup, deal score, price history
- Phase 4: alerts, admin dashboard, extension, deploy
