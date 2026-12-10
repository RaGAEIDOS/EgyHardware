import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActiveFilters } from '@/components/active-filters';
import { CategoryIcon, ChevronLeftIcon, ClockIcon, StoreIcon } from '@/components/icons';
import { ListingGrid } from '@/components/listing-grid';
import { Pagination } from '@/components/pagination';
import { ProductCard } from '@/components/product-card';
import { ResultsFilters } from '@/components/results-filters';
import { SectionHeading } from '@/components/section-heading';
import { SortTabs } from '@/components/sort-tabs';
import { SourceSearchLinks } from '@/components/source-search-links';
import { FacebookCta } from '@/components/facebook-cta';
import { CATEGORIES, CATEGORY_LABELS } from '@/lib/categories';
import { getDictionary, getServerLang } from '@/lib/i18n/server';
import { formatPrice, timeAgo } from '@/lib/format';
import { parseSearchFilters, type RawParams } from '@/lib/market/params';
import {
  categoryFromSlug,
  categorySlug,
  getCategoryStats,
  getProductSummaries,
  searchListings,
  type CategoryStats,
} from '@/lib/market/repository';

interface CategoryPageProps {
  params: { slug: string };
  searchParams?: RawParams;
}

function resolveCategory(slug: string) {
  const category = categoryFromSlug(slug);
  if (!category) return null;
  const label = CATEGORY_LABELS[category];
  if (!label) return null;
  return { category, label };
}

export function generateMetadata({ params }: CategoryPageProps): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const resolved = resolveCategory(params.slug);
  if (!resolved) return { title: dict.notFound.title };
  const name = lang === 'ar' ? resolved.label.ar : resolved.label.en;
  const stats = getCategoryStats(resolved.category);
  return {
    title: `${name} — ${dict.product.title}`,
    description: `${name}: ${stats.total} ${dict.results.countLabel} — ${dict.category.seo}`,
    alternates: { canonical: `/category/${params.slug}` },
    openGraph: { title: `${name} | EgyHardware`, description: dict.category.subtitle },
  };
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card px-3 py-2.5">
      <p className={`text-base font-extrabold tabular-nums ${accent ? 'text-primary' : 'text-foreground'}`}>{value}</p>
      <p className="mt-0.5 text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

export default function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const resolved = resolveCategory(params.slug);
  if (!resolved) notFound();

  const { category, label } = resolved;
  const name = lang === 'ar' ? label.ar : label.en;
  const filters = { ...parseSearchFilters(searchParams ?? {}), category };
  const result = searchListings(filters);
  const stats: CategoryStats = getCategoryStats(category);
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const products = getProductSummaries(500)
    .filter((product) => product.category === category)
    .slice(0, 4);
  const related = CATEGORIES.filter((entry) => entry !== category).slice(0, 7);

  return (
    <main className="container-page pb-16 pt-6">
      <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {dict.nav.home}
        </Link>
        <span>/</span>
        <Link href="/#categories" className="hover:text-foreground">
          {dict.nav.categories}
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">{name}</span>
      </nav>

      <section className="surface relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -end-8 -top-10 h-40 w-40 rounded-full bg-primary/10 blur-2xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-emerald-400 text-primary-foreground shadow-lg shadow-primary/20">
              <CategoryIcon category={category} className="h-7 w-7" />
            </span>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">{dict.category.title}</span>
              <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">{name}</h1>
              <p className="mt-1.5 max-w-2xl text-xs leading-6 text-muted-foreground">{dict.category.subtitle}</p>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <ClockIcon className="h-3.5 w-3.5" />
                {dict.results.updatedAt}: {timeAgo(result.lastUpdated, lang)}
              </p>
            </div>
          </div>
          <div className="grid w-full grid-cols-3 gap-2 sm:grid-cols-6 lg:w-auto lg:grid-cols-3">
            <StatCard label={dict.category.total} value={stats.total.toLocaleString('en-US')} />
            <StatCard label={dict.category.used} value={stats.used.toLocaleString('en-US')} />
            <StatCard label={dict.category.new} value={stats.new.toLocaleString('en-US')} accent />
            <StatCard label={dict.category.min} value={formatPrice(stats.minPrice, lang)} />
            <StatCard label={dict.category.median} value={formatPrice(stats.medianPrice, lang)} />
            <StatCard label={dict.category.max} value={formatPrice(stats.maxPrice, lang)} />
          </div>
        </div>
      </section>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <ActiveFilters filters={filters} dict={dict} lang={lang} basePath={`/category/${params.slug}`} />
        <SortTabs filters={filters} dict={dict} basePath={`/category/${params.slug}`} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[270px_1fr]">
        <div>
          <ResultsFilters
            facets={result.facets}
            filters={filters}
            dict={dict}
            lang={lang}
            basePath={`/category/${params.slug}`}
            lockedCategory={category}
          />
        </div>
        <div>
          {result.listings.length > 0 ? (
            <>
              <ListingGrid listings={result.listings} />
              <Pagination
                page={result.page}
                totalPages={totalPages}
                filters={filters}
                dict={dict}
                basePath={`/category/${params.slug}`}
              />
            </>
          ) : (
            <div className="surface p-10 text-center text-sm text-muted-foreground">{dict.results.noResults}</div>
          )}
        </div>
      </div>

      {products.length > 0 ? (
        <section className="pt-14">
          <SectionHeading
            title={dict.category.topProducts}
            icon={<StoreIcon className="h-5 w-5 text-primary" />}
            href={`/results?category=${encodeURIComponent(category)}`}
            linkLabel={dict.category.browseAll}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.slug} product={product} dict={dict} lang={lang} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{dict.nav.categories}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {related.map((entry) => (
            <Link
              key={entry}
              href={`/category/${categorySlug(entry)}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium transition-colors hover:border-primary/40 hover:text-primary"
            >
              <CategoryIcon category={entry} className="h-3.5 w-3.5" />
              {lang === 'ar' ? CATEGORY_LABELS[entry].ar : CATEGORY_LABELS[entry].en}
              <ChevronLeftIcon className="h-3 w-3 rtl:rotate-180" />
            </Link>
          ))}
        </div>
      </section>

      <FacebookCta
        query={`${label.ar} ${label.en}`}
        label={dict.listing.searchOnFacebook}
        hint={dict.results.facebookHint}
        className="mt-10"
      />
      <SourceSearchLinks query={name} dict={dict} lang={lang} limit={6} />
    </main>
  );
}
