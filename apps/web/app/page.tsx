import Link from 'next/link';
import type { Metadata } from 'next';
import { CategoryGrid } from '@/components/category-grid';
import { Disclaimer } from '@/components/disclaimer';
import { FacebookCta } from '@/components/facebook-cta';
import { LiveVisitors } from '@/components/live-visitors';
import { ListingGrid } from '@/components/listing-grid';
import { ProductCard } from '@/components/product-card';
import { SearchBar } from '@/components/search-bar';
import { SectionHeading } from '@/components/section-heading';
import { StatsStrip } from '@/components/stats-strip';
import {
  ChevronLeftIcon,
  ClockIcon,
  LogoIcon,
  SparkIcon,
  StoreIcon,
  TagIcon,
} from '@/components/icons';
import { getDictionary, getServerLang } from '@/lib/i18n/server';
import {
  getAllListings,
  getDealListings,
  getHomeStats,
  getProductSummaries,
  getUsedListings,
} from '@/lib/market/repository';
import { SOURCE_DEFINITIONS, SOURCE_GROUP_LABELS, sourcesByGroup } from '@/lib/market/sources';

export function generateMetadata(): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  return {
    title: dict.meta.title,
    description: dict.meta.description,
    alternates: { canonical: '/' },
  };
}

export default function HomePage() {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const stats = getHomeStats();
  const deals = getDealListings(3);
  const fallback = getAllListings()
    .filter((listing) => listing.availability === 'in-stock' && listing.priceEgp !== null && listing.imageUrl)
    .slice(0, 3);
  const featured = deals.length >= 3 ? deals : fallback;
  const products = getProductSummaries(8);
  const used = getUsedListings(6);
  const groups = sourcesByGroup();
  const liveSources = SOURCE_DEFINITIONS.filter((source) => source.access === 'public-api' || source.access === 'public-pages');

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/70">
        <div className="absolute inset-0 bg-brand-glow" />
        <div className="aurora absolute inset-0 opacity-90" aria-hidden="true" />
        <div className="absolute inset-0 bg-grid opacity-40 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
        <div className="container-page relative pb-10 pt-12 text-center sm:pb-14 sm:pt-16">
          <div className="fade-up mx-auto mb-6 max-w-2xl">
            <p className="text-gradient-brand text-balance text-lg font-extrabold leading-9 sm:text-xl">{dict.home.ayah}</p>
            <p className="mt-1 text-[11px] font-medium text-muted-foreground/90">{dict.home.ayahSource}</p>
          </div>
          <div className="fade-up flex flex-wrap items-center justify-center gap-2">
            <span className="chip border-primary/30 bg-primary/10 text-primary">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
              {dict.home.kicker}
            </span>
            <LiveVisitors />
          </div>

          <h1
            className="fade-up text-gradient-brand mx-auto mt-5 max-w-4xl text-balance text-3xl font-extrabold leading-[1.25] tracking-tight sm:text-5xl lg:text-[3.4rem]"
            style={{ animationDelay: '60ms' }}
          >
            {dict.home.title}
          </h1>
          <p
            className="fade-up mx-auto mt-4 max-w-2xl text-pretty text-sm leading-7 text-muted-foreground sm:text-base"
            style={{ animationDelay: '120ms' }}
          >
            {dict.home.subtitle}
          </p>

          <div className="fade-up mx-auto mt-7 max-w-3xl" style={{ animationDelay: '180ms' }}>
            <SearchBar placeholder={dict.home.searchPlaceholder} buttonLabel={dict.home.searchButton} className="glow-brand" />
          </div>

          <div className="fade-up mt-4 flex flex-wrap items-center justify-center gap-2" style={{ animationDelay: '240ms' }}>
            <span className="text-[11px] font-semibold text-muted-foreground">{dict.home.popular}:</span>
            {dict.home.popularQueries.map((query) => (
              <Link
                key={query}
                href={`/results?q=${encodeURIComponent(query)}`}
                className="rounded-full border border-border/80 bg-background/70 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                {query}
              </Link>
            ))}
          </div>

          <div className="fade-up mx-auto mt-6 max-w-md" style={{ animationDelay: '270ms' }}>
            <FacebookCta
              query={lang === 'ar' ? 'قطع كمبيوتر مستعملة' : 'used PC parts'}
              label={dict.listing.searchOnFacebook}
              hint={dict.results.facebookHint}
            />
          </div>

          <div className="fade-up mx-auto mt-9 max-w-5xl" style={{ animationDelay: '300ms' }}>
            <StatsStrip stats={stats} dict={dict} lang={lang} />
          </div>
        </div>
      </section>

      <main className="container-page pb-16">
        <section id="categories" className="scroll-mt-24 pt-12">
          <SectionHeading
            title={dict.home.categoriesTitle}
            subtitle={dict.home.categoriesSubtitle}
            icon={<TagIcon className="h-5 w-5 text-primary" />}
            href="/results"
            linkLabel={dict.common.viewAll}
          />
          <CategoryGrid lang={lang} />
        </section>

        <section className="pt-14">
          <SectionHeading
            title={dict.home.latestDeals}
            subtitle={dict.home.latestDealsSubtitle}
            icon={<SparkIcon className="h-5 w-5 text-primary" />}
            href="/results?sort=bestDeal"
            linkLabel={dict.common.viewAll}
          />
          <ListingGrid listings={featured} />
        </section>

        {products.length > 0 ? (
          <section className="pt-14">
            <SectionHeading
              title={dict.home.stats.products}
              subtitle={dict.product.title}
              icon={<StoreIcon className="h-5 w-5 text-primary" />}
              href="/results?sort=relevance"
              linkLabel={dict.common.viewAll}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.slug} product={product} dict={dict} lang={lang} />
              ))}
            </div>
          </section>
        ) : null}

        <section className="pt-14">
          <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/15 via-card to-card p-6 shadow-2xl shadow-primary/10 backdrop-blur-xl sm:p-10">
            <div className="absolute -end-10 -top-16 h-56 w-56 rounded-full bg-primary/20 blur-3xl" />
            <div className="relative grid items-center gap-6 lg:grid-cols-[1.4fr_1fr]">
              <div>
                <span className="chip border-primary/30 bg-background/70 text-primary">
                  <SparkIcon className="h-3.5 w-3.5" />
                  {dict.home.builderCta}
                </span>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{dict.home.builderTitle}</h2>
                <p className="mt-2 max-w-xl text-sm leading-7 text-muted-foreground">{dict.home.builderSubtitle}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-medium text-muted-foreground">
                  <span className="chip">{dict.builder.compatibility}</span>
                  <span className="chip">{dict.builder.total}</span>
                  <span className="chip">{dict.builder.share}</span>
                </div>
              </div>
              <div className="flex flex-col gap-2.5 rounded-2xl border border-border/70 bg-background/60 p-4 backdrop-blur-xl">
                {[
                  { label: dict.builder.checks.socket, value: 'AM4 / AM5 / LGA1700' },
                  { label: dict.builder.checks.ram, value: 'DDR4 / DDR5' },
                  { label: dict.builder.checks.psu, value: '450W – 1000W' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-3 rounded-lg bg-card/80 px-3 py-2.5 text-xs shadow-sm">
                    <span className="text-muted-foreground">{row.label}</span>
                    <span className="font-bold tabular-nums">{row.value}</span>
                  </div>
                ))}
                <Link href="/builder" className="btn-brand mt-1 h-11 w-full text-sm">
                  {dict.home.builderCta}
                  <ChevronLeftIcon className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="pt-14">
          <SectionHeading
            title={dict.used.title}
            subtitle={dict.used.subtitle}
            icon={<ClockIcon className="h-5 w-5 text-primary" />}
            href="/used"
            linkLabel={dict.home.usedCta}
          />
          <ListingGrid listings={used} />
        </section>

        <section className="pt-14">
          <SectionHeading
            title={dict.home.sourcesTitle}
            subtitle={dict.home.sourcesSubtitle}
            icon={<StoreIcon className="h-5 w-5 text-primary" />}
            href="/sources"
            linkLabel={dict.home.sourcesCta}
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(Object.keys(groups) as Array<keyof typeof groups>)
              .filter((group) => group !== 'discovery' && groups[group].length > 0)
              .map((group) => (
                <Link
                  key={group}
                  href="/sources"
                  className="card-rise group glass rounded-2xl border border-border/80 p-4 transition-all hover:-translate-y-1 hover:border-primary/45 hover:shadow-xl hover:shadow-primary/10"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">{SOURCE_GROUP_LABELS[group][lang]}</h3>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold tabular-nums text-primary">
                      {groups[group].length}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[11px] leading-5 text-muted-foreground">
                    {lang === 'ar' ? SOURCE_GROUP_LABELS[group].descriptionAr : SOURCE_GROUP_LABELS[group].descriptionEn}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                    {dict.common.viewAll}
                    <ChevronLeftIcon className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 rtl:rotate-180" />
                  </span>
                </Link>
              ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {liveSources.slice(0, 12).map((source) => (
              <span key={source.id} className="chip bg-card">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {lang === 'ar' ? source.nameAr : source.name}
              </span>
            ))}
          </div>
        </section>

        <section className="pt-14">
          <SectionHeading title={dict.home.howTitle} icon={<LogoIcon className="h-5 w-5 text-primary" />} />
          <div className="grid gap-3 sm:grid-cols-3">
            {dict.home.howSteps.map((step, index) => (
              <div key={step.title} className="card-rise glass relative overflow-hidden rounded-2xl border border-border/80 p-5 transition-all hover:-translate-y-1 hover:border-primary/40">
                <span className="text-gradient-brand absolute -end-1 -top-3 text-6xl font-extrabold opacity-90">{index + 1}</span>
                <h3 className="text-sm font-bold">{step.title}</h3>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="pt-14">
          <div className="glass rounded-2xl border border-border/80 p-6 sm:p-8">
            <h2 className="text-lg font-extrabold sm:text-xl">{dict.home.seoTitle}</h2>
            <p className="mt-3 text-sm leading-8 text-muted-foreground">{dict.home.seoBody}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {['RTX 3060', 'Ryzen 5', 'DDR4 16GB', 'SSD NVMe', 'i7 laptop'].map((term) => (
                <Link
                  key={term}
                  href={`/results?q=${encodeURIComponent(term)}`}
                  className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium transition-colors hover:border-primary/40 hover:text-primary"
                >
                  {term}
                </Link>
              ))}
            </div>
          </div>
          <Disclaimer />
        </section>
      </main>
    </>
  );
}
