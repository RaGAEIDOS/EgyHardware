import type { Metadata } from 'next';
import Link from 'next/link';
import { CategoryGrid } from '@/components/category-grid';
import { Disclaimer } from '@/components/disclaimer';
import { CategoryIcon, ChevronLeftIcon, ClockIcon, SparkIcon } from '@/components/icons';
import { SectionHeading } from '@/components/section-heading';
import { CATEGORIES, CATEGORY_LABELS } from '@/lib/categories';
import { formatPrice, timeAgo } from '@/lib/format';
import { getDictionary, getServerLang } from '@/lib/i18n/server';
import { categorySlug, getCatalogMeta, getCategoryStats } from '@/lib/market/repository';

export function generateMetadata(): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  return {
    title: dict.nav.categories,
    description: dict.home.categoriesSubtitle,
    alternates: { canonical: '/categories' },
    openGraph: { title: `${dict.nav.categories} | EgyHardware`, description: dict.home.categoriesSubtitle },
  };
}

export default function CategoriesPage() {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const meta = getCatalogMeta();
  const rows = CATEGORIES.map((category) => ({
    category,
    label: CATEGORY_LABELS[category],
    slug: categorySlug(category),
    stats: getCategoryStats(category),
  }));
  const withPrices = rows.filter((row) => row.stats.total > 0);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: dict.nav.categories,
    description: dict.home.categoriesSubtitle,
    hasPart: rows.map((row) => ({
      '@type': 'CollectionPage',
      name: row.label[lang],
      url: `/category/${row.slug}`,
    })),
  };

  return (
    <main className="container-page pb-16 pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <nav className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {dict.nav.home}
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">{dict.nav.categories}</span>
      </nav>

      <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-9">
        <div className="absolute -end-12 -top-16 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="chip border-primary/30 bg-primary/10 text-primary">
            <SparkIcon className="h-3.5 w-3.5" />
            {CATEGORIES.length} {dict.nav.categories}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">{dict.home.categoriesTitle}</h1>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">{dict.home.categoriesSubtitle}</p>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ClockIcon className="h-3.5 w-3.5" />
            {dict.results.updatedAt}: {timeAgo(meta.generatedAt, lang)}
          </p>
        </div>

        <dl className="relative mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: dict.home.stats.listings, value: meta.total },
            { label: dict.home.stats.used, value: meta.used },
            { label: dict.home.stats.sources, value: meta.sources.length },
            { label: dict.home.stats.newThisRun, value: meta.newThisRun },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-border/70 bg-background/70 px-3 py-2.5 backdrop-blur">
              <dd className="text-base font-extrabold tabular-nums">{item.value.toLocaleString('en-US')}</dd>
              <dt className="mt-0.5 text-[10px] text-muted-foreground">{item.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="pt-10">
        <SectionHeading
          title={dict.home.categoriesTitle}
          subtitle={dict.home.categoriesSubtitle}
          icon={<CategoryIcon category="CPU" className="h-5 w-5 text-primary" />}
        />
        <CategoryGrid lang={lang} />
      </section>

      <section className="pt-12">
        <SectionHeading
          title={dict.category.title}
          subtitle={lang === 'ar' ? 'نطاق الأسعار لكل فئة من الإعلانات المتاحة حالياً.' : 'Price ranges per category from currently listed items.'}
          icon={<SparkIcon className="h-5 w-5 text-primary" />}
        />

        <div className="hidden overflow-hidden rounded-2xl border border-border/80 md:block">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-start text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-start font-bold">{dict.nav.categories}</th>
                <th className="px-4 py-3 text-start font-bold">{dict.category.total}</th>
                <th className="px-4 py-3 text-start font-bold">{dict.category.used}</th>
                <th className="px-4 py-3 text-start font-bold">{dict.category.new}</th>
                <th className="px-4 py-3 text-start font-bold">{dict.category.min}</th>
                <th className="px-4 py-3 text-start font-bold">{dict.category.median}</th>
                <th className="px-4 py-3 text-start font-bold">{dict.category.max}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 bg-card">
              {withPrices.map((row) => (
                <tr key={row.category} className="transition-colors hover:bg-accent/30">
                  <td className="px-4 py-3">
                    <Link href={`/category/${row.slug}`} className="inline-flex items-center gap-2 font-bold hover:text-primary">
                      <CategoryIcon category={row.category} className="h-4 w-4 text-primary" />
                      {row.label[lang]}
                    </Link>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{row.stats.total.toLocaleString('en-US')}</td>
                  <td className="px-4 py-3 tabular-nums text-muted-foreground">{row.stats.used.toLocaleString('en-US')}</td>
                  <td className="px-4 py-3 tabular-nums text-muted-foreground">{row.stats.new.toLocaleString('en-US')}</td>
                  <td className="px-4 py-3 tabular-nums text-muted-foreground">{formatPrice(row.stats.minPrice, lang)}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{formatPrice(row.stats.medianPrice, lang)}</td>
                  <td className="px-4 py-3 tabular-nums text-muted-foreground">{formatPrice(row.stats.maxPrice, lang)}</td>
                  <td className="px-4 py-3 text-end">
                    <Link href={`/category/${row.slug}`} className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      {dict.common.viewAll}
                      <ChevronLeftIcon className="h-3 w-3 rtl:rotate-180" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 md:hidden">
          {withPrices.map((row) => (
            <Link key={row.category} href={`/category/${row.slug}`} className="surface p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-bold">
                  <CategoryIcon category={row.category} className="h-4 w-4 text-primary" />
                  {row.label[lang]}
                </span>
                <span className="text-[11px] text-muted-foreground">{row.stats.total.toLocaleString('en-US')}</span>
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
                <div>
                  <dt className="text-muted-foreground">{dict.category.min}</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">{formatPrice(row.stats.minPrice, lang)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{dict.category.median}</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">{formatPrice(row.stats.medianPrice, lang)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{dict.category.max}</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">{formatPrice(row.stats.maxPrice, lang)}</dd>
                </div>
              </dl>
            </Link>
          ))}
        </div>
      </section>

      <Disclaimer />
    </main>
  );
}
