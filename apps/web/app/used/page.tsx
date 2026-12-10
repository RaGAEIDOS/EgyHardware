import type { Metadata } from 'next';
import Link from 'next/link';
import { ActiveFilters } from '@/components/active-filters';
import { Disclaimer } from '@/components/disclaimer';
import { CategoryIcon, ChevronLeftIcon, ClockIcon, MapPinIcon, SparkIcon, StoreIcon } from '@/components/icons';
import { ListingGrid } from '@/components/listing-grid';
import { Pagination } from '@/components/pagination';
import { ResultsFilters } from '@/components/results-filters';
import { SectionHeading } from '@/components/section-heading';
import { SortTabs } from '@/components/sort-tabs';
import { SourceSearchLinks } from '@/components/source-search-links';
import { FacebookCta } from '@/components/facebook-cta';
import { CATEGORIES, CATEGORY_LABELS } from '@/lib/categories';
import { getDictionary, getServerLang } from '@/lib/i18n/server';
import { formatPrice, timeAgo } from '@/lib/format';
import { formatCity } from '@/lib/market/cities';
import { parseSearchFilters, type RawParams } from '@/lib/market/params';
import {
  assessMarketDeal,
  categorySlug,
  dealRatioForListing,
  getAllListings,
  getCategoryStats,
  getSourceCatalogStats,
  searchListings,
} from '@/lib/market/repository';
import { getSourceDefinition } from '@/lib/market/sources';
import { median } from '@/lib/deal';

interface UsedPageProps {
  searchParams?: RawParams;
}

export function generateMetadata(): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  return {
    title: dict.used.title,
    description: dict.used.intro,
    alternates: { canonical: '/used' },
  };
}

export default function UsedPage({ searchParams }: UsedPageProps) {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const filters = { ...parseSearchFilters(searchParams ?? {}), condition: 'used' };
  const result = searchListings(filters);
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  const allUsed = getAllListings().filter((listing) => listing.condition === 'used');
  const usedPrices = allUsed.map((listing) => listing.priceEgp).filter((price): price is number => price !== null);
  const usedInStock = allUsed.filter((listing) => listing.availability === 'in-stock').length;
  const usedSources = new Set(allUsed.map((listing) => listing.sourceId)).size;

  const topDeals = allUsed
    .filter((listing) => listing.availability === 'in-stock' && listing.priceEgp !== null && listing.imageUrl)
    .map((listing) => ({ listing, ratio: dealRatioForListing(listing), label: assessMarketDeal(listing) }))
    .filter((entry) => entry.label === 'good-deal')
    .sort((a, b) => (a.ratio ?? 99) - (b.ratio ?? 99))
    .slice(0, 3)
    .map((entry) => entry.listing);

  const categoryRows = CATEGORIES.map((category) => ({ category, stats: getCategoryStats(category) }))
    .filter((row) => row.stats.used > 0)
    .sort((a, b) => b.stats.used - a.stats.used);

  const cityCounts = new Map<string, number>();
  for (const listing of allUsed) {
    if (!listing.city) continue;
    cityCounts.set(listing.city, (cityCounts.get(listing.city) ?? 0) + 1);
  }
  const cities = [...cityCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);

  const sourceStats = [...getSourceCatalogStats().values()]
    .filter((entry) => entry.used > 0)
    .sort((a, b) => b.used - a.used)
    .slice(0, 10);

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: dict.used.faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    <main className="container-page pb-16 pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />

      <nav className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {dict.nav.home}
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">{dict.nav.used}</span>
      </nav>

      <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-sky-500/10 via-card to-card p-6 sm:p-9">
        <div className="absolute -end-10 -top-16 h-52 w-52 rounded-full bg-sky-500/15 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="chip border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300">
            <ClockIcon className="h-3.5 w-3.5" />
            {dict.nav.used}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">{dict.used.title}</h1>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">{dict.used.subtitle}</p>
          <p className="mt-3 max-w-2xl text-xs leading-6 text-muted-foreground/90">{dict.used.intro}</p>
        </div>
        <dl className="relative mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: dict.category.total, value: allUsed.length.toLocaleString('en-US') },
            { label: dict.results.inStock, value: usedInStock.toLocaleString('en-US') },
            { label: dict.results.sourcesCount, value: usedSources.toLocaleString('en-US') },
            { label: dict.results.median, value: formatPrice(median(usedPrices), lang) },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-border/70 bg-background/70 px-3 py-2.5 backdrop-blur">
              <dd className="text-lg font-extrabold tabular-nums">{item.value}</dd>
              <dt className="mt-0.5 text-[10px] text-muted-foreground">{item.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {topDeals.length > 0 ? (
        <section className="pt-10">
          <SectionHeading
            title={dict.used.topDeals}
            subtitle={dict.home.latestDealsSubtitle}
            icon={<SparkIcon className="h-5 w-5 text-primary" />}
            href="/results?condition=used&sort=bestDeal"
            linkLabel={dict.common.viewAll}
          />
          <ListingGrid listings={topDeals} />
        </section>
      ) : null}

      <section className="pt-10">
        <SectionHeading title={dict.used.categories} icon={<CategoryIcon category="CPU" className="h-5 w-5 text-primary" />} />
        <div className="flex flex-wrap gap-2">
          {categoryRows.map(({ category, stats }) => (
            <Link
              key={category}
              href={`/category/${categorySlug(category)}?condition=used`}
              className="group inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold transition-colors hover:border-primary/40 hover:text-primary"
            >
              <CategoryIcon category={category} className="h-4 w-4 text-primary" />
              {lang === 'ar' ? CATEGORY_LABELS[category].ar : CATEGORY_LABELS[category].en}
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                {stats.used}
              </span>
              <ChevronLeftIcon className="h-3.5 w-3.5 opacity-50 rtl:rotate-180" />
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-10 grid gap-5 lg:grid-cols-[1fr_300px]">
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">{dict.results.resultsFor} {dict.nav.used}</h2>
            <SortTabs filters={filters} dict={dict} basePath="/used" />
          </div>
          <ActiveFilters filters={filters} dict={dict} lang={lang} basePath="/used" />
          <div className="mt-4 grid gap-5 xl:grid-cols-[240px_1fr]">
            <ResultsFilters facets={result.facets} filters={filters} dict={dict} lang={lang} basePath="/used" />
            <div>
              {result.listings.length > 0 ? (
                <>
                  <ListingGrid listings={result.listings} />
                  <Pagination page={result.page} totalPages={totalPages} filters={filters} dict={dict} basePath="/used" />
                </>
              ) : (
                <div className="surface p-10 text-center text-sm text-muted-foreground">{dict.results.noResults}</div>
              )}
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="surface p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <MapPinIcon className="h-4 w-4 text-primary" />
              {dict.used.cities}
            </h2>
            <ul className="mt-3 space-y-1">
              {cities.map(([city, count]) => (
                <li key={city}>
                  <Link
                    href={`/results?condition=used&city=${encodeURIComponent(city)}`}
                    className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-muted"
                  >
                    <span>{formatCity(city, lang)}</span>
                    <span className="font-bold tabular-nums text-muted-foreground">{count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="surface p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <StoreIcon className="h-4 w-4 text-primary" />
              {dict.used.sources}
            </h2>
            <ul className="mt-3 space-y-2">
              {sourceStats.map((entry) => {
                const definition = getSourceDefinition(entry.sourceId);
                return (
                  <li key={entry.sourceId} className="flex items-center justify-between gap-2 text-xs">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {definition ? (lang === 'ar' ? definition.nameAr : definition.name) : entry.sourceId}
                      </span>
                      {entry.lastChecked ? (
                        <span className="block text-[10px] text-muted-foreground">
                          {timeAgo(entry.lastChecked, lang)}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                      {entry.used}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>

      <section className="mt-12">
        <SectionHeading title={dict.used.faqTitle} />
        <div className="grid gap-3 sm:grid-cols-3">
          {dict.used.faq.map((item) => (
            <details key={item.q} className="surface group p-4 open:border-primary/30">
              <summary className="cursor-pointer list-none text-sm font-bold marker:hidden">
                {item.q}
                <span className="mt-2 block h-px w-full bg-border/60" />
              </summary>
              <p className="mt-2 text-xs leading-6 text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <FacebookCta
        query={lang === 'ar' ? 'قطع كمبيوتر مستعملة' : 'used PC parts'}
        label={dict.listing.searchOnFacebook}
        hint={dict.results.facebookHint}
        className="mt-8"
      />
      <SourceSearchLinks query={lang === 'ar' ? 'قطع كمبيوتر مستعملة' : 'used PC parts'} dict={dict} lang={lang} />
      <Disclaimer />
    </main>
  );
}
