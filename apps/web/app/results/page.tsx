import type { Metadata } from 'next';
import Link from 'next/link';
import { ActiveFilters } from '@/components/active-filters';
import { EmptyState } from '@/components/empty-state';
import { ListingCard } from '@/components/listing-card';
import { ListingGrid } from '@/components/listing-grid';
import { Pagination } from '@/components/pagination';
import { ResultsFilters } from '@/components/results-filters';
import { SearchBar } from '@/components/search-bar';
import { SortTabs } from '@/components/sort-tabs';
import { SourceSearchLinks } from '@/components/source-search-links';
import { FacebookCta } from '@/components/facebook-cta';
import { ClockIcon, GlobeIcon, SparkIcon } from '@/components/icons';
import { CATEGORY_LABELS } from '@/lib/categories';
import { getDictionary, getServerLang } from '@/lib/i18n/server';
import { formatPrice, timeAgo } from '@/lib/format';
import { isGoogleEnabled, searchGoogle } from '@/lib/market/google';
import { parseSearchFilters, type RawParams } from '@/lib/market/params';
import { searchListings } from '@/lib/market/repository';

interface ResultsPageProps {
  searchParams?: RawParams;
}

function resultsTitle(filters: ReturnType<typeof parseSearchFilters>, lang: 'ar' | 'en'): string {
  if (filters.category) {
    const labels = CATEGORY_LABELS[filters.category];
    if (labels) return lang === 'ar' ? labels.ar : labels.en;
  }
  return '';
}

export function generateMetadata({ searchParams }: ResultsPageProps): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const filters = parseSearchFilters(searchParams ?? {});
  const category = resultsTitle(filters, lang);
  const title = filters.q
    ? `${dict.results.resultsFor} ${filters.q}`
    : category
      ? `${category} — ${dict.product.title}`
      : dict.results.title;
  const description = filters.q
    ? `${dict.results.resultsFor} ${filters.q} — ${dict.meta.description}`
    : dict.meta.description;
  return {
    title,
    description,
    alternates: { canonical: filters.q ? `/results?q=${encodeURIComponent(filters.q)}` : '/results' },
    robots: { index: Boolean(filters.q || filters.category), follow: true },
  };
}

export default async function ResultsPage({ searchParams }: ResultsPageProps) {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const filters = parseSearchFilters(searchParams ?? {});
  const result = searchListings(filters);
  const categoryLabel = resultsTitle(filters, lang);
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const google = filters.q ? await searchGoogle(filters.q, 6) : { listings: [], error: null, enabled: isGoogleEnabled() };
  const showGoogle = google.listings.length > 0;

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: filters.q ? `${dict.results.resultsFor} ${filters.q}` : dict.results.title,
    numberOfItems: result.total,
    itemListElement: result.listings.slice(0, 20).map((listing, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: listing.url,
      name: listing.title,
      ...(listing.priceEgp !== null
        ? {
            offers: {
              '@type': 'Offer',
              price: listing.priceEgp,
              priceCurrency: 'EGP',
              availability:
                listing.availability === 'in-stock' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
              url: listing.url,
            },
          }
        : {}),
    })),
  };

  return (
    <main className="container-page pb-16 pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd).replace(/</g, '\\u003c') }} />

      <nav className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {dict.nav.home}
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">{filters.q ? dict.results.resultsFor : dict.results.title}</span>
      </nav>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {filters.q ? (
              <>
                {dict.results.resultsFor} <span className="text-primary">«{filters.q}»</span>
              </>
            ) : categoryLabel ? (
              <span className="text-primary">{categoryLabel}</span>
            ) : (
              dict.results.title
            )}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>
              {result.total.toLocaleString('en-US')} {dict.results.countLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <ClockIcon className="h-3.5 w-3.5" />
              {dict.results.updatedAt}: {timeAgo(result.lastUpdated, lang)}
            </span>
            {result.stats.medianPrice !== null ? (
              <span>
                {dict.results.median}: {formatPrice(result.stats.medianPrice, lang)}
              </span>
            ) : null}
          </p>
        </div>
        <div className="w-full max-w-md lg:w-80">
          <SearchBar compact placeholder={dict.results.searchPlaceholder} defaultValue={filters.q} />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <ActiveFilters filters={filters} dict={dict} lang={lang} />
        <SortTabs filters={filters} dict={dict} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[270px_1fr]">
        <div>
          <ResultsFilters facets={result.facets} filters={filters} dict={dict} lang={lang} />
          <div className="surface mt-4 hidden p-4 lg:block">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{dict.results.updatedAt}</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">{dict.home.stats.listings}</dt>
                <dd className="font-bold tabular-nums">{result.catalogCount.toLocaleString('en-US')}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">{dict.results.inStock}</dt>
                <dd className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {result.stats.inStock.toLocaleString('en-US')}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">{dict.results.sourcesCount}</dt>
                <dd className="font-bold tabular-nums">{result.stats.sources}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">{dict.results.median}</dt>
                <dd className="font-bold tabular-nums">{formatPrice(result.stats.medianPrice, lang)}</dd>
              </div>
            </dl>
            <p className="mt-3 border-t border-border/60 pt-3 text-[10px] leading-4 text-muted-foreground">
              {dict.disclaimer.text}
            </p>
          </div>
        </div>

        <div>
          {result.listings.length > 0 ? (
            <>
              <ListingGrid listings={result.listings} />
              <Pagination page={result.page} totalPages={totalPages} filters={filters} dict={dict} />
            </>
          ) : (
            <EmptyState dict={dict} query={filters.q} suggestions={dict.home.popularQueries} />
          )}

          {showGoogle ? (
            <section className="mt-10">
              <div className="mb-4 flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <GlobeIcon className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-bold">
                    {dict.results.googleLive}
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                      {google.listings.length}
                    </span>
                  </h2>
                  <p className="text-[11px] text-muted-foreground">{dict.results.sourceLinksSubtitle}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {google.listings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            </section>
          ) : null}

          <FacebookCta
            query={filters.q || categoryLabel || (lang === 'ar' ? 'قطع كمبيوتر' : 'PC parts')}
            label={dict.listing.searchOnFacebook}
            hint={dict.results.facebookHint}
            className="mt-8"
          />

          <SourceSearchLinks query={filters.q || categoryLabel} dict={dict} lang={lang} />

          {!isGoogleEnabled() ? (
            <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <SparkIcon className="h-3.5 w-3.5 text-primary" />
              {dict.results.googleDisabled}
            </p>
          ) : null}
        </div>
      </div>
    </main>
  );
}
