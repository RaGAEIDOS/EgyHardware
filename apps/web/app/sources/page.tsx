import type { Metadata } from 'next';
import Link from 'next/link';
import { Disclaimer } from '@/components/disclaimer';
import { ExternalLinkIcon, GlobeIcon, SearchIcon, SparkIcon, StoreIcon } from '@/components/icons';
import { SectionHeading } from '@/components/section-heading';
import { getDictionary, getServerLang } from '@/lib/i18n/server';
import { timeAgo } from '@/lib/format';
import type { RawParams } from '@/lib/market/params';
import { firstParam } from '@/lib/market/params';
import { getCatalogMeta, getSourceCatalogStats } from '@/lib/market/repository';
import {
  SOURCE_DEFINITIONS,
  SOURCE_GROUP_LABELS,
  directSearchUrl,
  googleSearchUrl,
  sourcesByGroup,
  type SourceDefinition,
  type SourceGroup,
} from '@/lib/market/sources';

interface SourcesPageProps {
  searchParams?: RawParams;
}

export function generateMetadata(): Metadata {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  return {
    title: dict.sources.title,
    description: dict.sources.intro,
    alternates: { canonical: '/sources' },
  };
}

const ACCESS_LABEL_KEYS = {
  'public-api': 'publicApi',
  'public-pages': 'publicPages',
  'google-index': 'googleIndex',
  'deep-link': 'deepLink',
} as const;

function SourceCard({
  source,
  lang,
  dict,
  query,
  stats,
}: {
  source: SourceDefinition;
  lang: 'ar' | 'en';
  dict: ReturnType<typeof getDictionary>;
  query: string;
  stats?: { listings: number; used: number; inStock: number; lastChecked: string | null };
}) {
  const direct = directSearchUrl(source, query);
  const google = googleSearchUrl(source, query);
  const note = lang === 'ar' ? source.noteAr : source.noteEn;
  const supported = Boolean(direct);

  return (
    <article className="surface flex h-full flex-col p-4 transition-colors hover:border-primary/30">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold">{lang === 'ar' ? source.nameAr : source.name}</h3>
          {source.domain ? (
            <p className="truncate text-[11px] text-muted-foreground" dir="ltr">
              {source.domain}
            </p>
          ) : null}
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
            supported
              ? 'bg-primary/10 text-primary'
              : 'bg-muted text-muted-foreground'
          }`}
        >
          {dict.sourceAccess[ACCESS_LABEL_KEYS[source.access]]}
        </span>
      </div>

      <p className="mt-2 line-clamp-3 text-[11px] leading-5 text-muted-foreground">{note}</p>

      {stats && stats.listings > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5 text-[10px]">
          <span className="rounded-full bg-muted px-2 py-0.5 font-medium">
            {stats.listings} {dict.sources.listings}
          </span>
          {stats.used > 0 ? (
            <span className="rounded-full bg-sky-500/10 px-2 py-0.5 font-semibold text-sky-700 dark:text-sky-300">
              {stats.used} {dict.sources.used}
            </span>
          ) : null}
          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
            {stats.inStock} {dict.sources.inStock}
          </span>
        </div>
      ) : (
        <div className="mt-3">
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
            {source.type === 'social' ? dict.sourceType.social : source.type === 'classified' ? dict.sourceType.classified : dict.sourceType.store}
          </span>
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <div className="flex items-center gap-1">
          {direct ? (
            <a
              href={direct}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <SearchIcon className="h-3.5 w-3.5" />
              {dict.sources.searchOn}
            </a>
          ) : null}
          <a
            href={google}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <GlobeIcon className="h-3.5 w-3.5" />
            {dict.sources.googleSearch}
          </a>
        </div>
        <a
          href={source.homepage}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label={source.name}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:text-primary"
        >
          <ExternalLinkIcon className="h-3.5 w-3.5" />
        </a>
      </div>
    </article>
  );
}

export default function SourcesPage({ searchParams }: SourcesPageProps) {
  const lang = getServerLang();
  const dict = getDictionary(lang);
  const query = (firstParam(searchParams?.q) ?? '').trim() || (lang === 'ar' ? 'قطع كمبيوتر' : 'PC parts');
  const meta = getCatalogMeta();
  const stats = getSourceCatalogStats();
  const groups = sourcesByGroup();
  const liveCount = SOURCE_DEFINITIONS.filter(
    (source) => source.access === 'public-api' || source.access === 'public-pages',
  ).length;
  const deepLinkCount = SOURCE_DEFINITIONS.filter((source) => source.access === 'deep-link').length;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: dict.sources.title,
    description: dict.sources.intro,
    hasPart: SOURCE_DEFINITIONS.filter((source) => source.domain).map((source) => ({
      '@type': 'WebSite',
      name: source.name,
      url: source.homepage,
    })),
  };

  const groupOrder: SourceGroup[] = ['classifieds', 'used', 'retail', 'social', 'discovery'];

  return (
    <main className="container-page pb-16 pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <nav className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          {dict.nav.home}
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">{dict.nav.sources}</span>
      </nav>

      <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-9">
        <div className="absolute -end-12 -top-16 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="chip border-primary/30 bg-primary/10 text-primary">
            <StoreIcon className="h-3.5 w-3.5" />
            {SOURCE_DEFINITIONS.length} {dict.sources.groupCount}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">{dict.sources.title}</h1>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">{dict.sources.subtitle}</p>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">{dict.sources.intro}</p>
        </div>

        <form action="/sources" method="get" className="relative mt-6 flex max-w-2xl flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              name="q"
              defaultValue={firstParam(searchParams?.q) ?? ''}
              placeholder={dict.sources.searchPlaceholder}
              className="h-11 w-full rounded-xl border border-border bg-background ps-10 pe-3 text-sm outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {dict.sources.searchCta}
          </button>
        </form>

        <dl className="relative mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: dict.sources.groupCount, value: SOURCE_DEFINITIONS.length.toLocaleString('en-US') },
            { label: dict.sources.live, value: liveCount.toLocaleString('en-US') },
            { label: dict.sources.totalListings, value: meta.total.toLocaleString('en-US') },
            { label: dict.sources.updated, value: timeAgo(meta.generatedAt, lang) },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-border/70 bg-background/70 px-3 py-2.5 backdrop-blur">
              <dd className="text-base font-extrabold tabular-nums">{item.value}</dd>
              <dt className="mt-0.5 text-[10px] text-muted-foreground">{item.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10 space-y-12">
        {groupOrder.map((group) => {
          const entries = groups[group];
          if (entries.length === 0) return null;
          const label = SOURCE_GROUP_LABELS[group];
          return (
            <section key={group} id={group}>
              <SectionHeading
                title={label[lang]}
                subtitle={lang === 'ar' ? label.descriptionAr : label.descriptionEn}
                icon={<SparkIcon className="h-5 w-5 text-primary" />}
              />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {entries.map((source) => (
                  <SourceCard key={source.id} source={source} lang={lang} dict={dict} query={query} stats={stats.get(source.id)} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section className="mt-12 grid gap-4 lg:grid-cols-2">
        <div className="surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <GlobeIcon className="h-4 w-4 text-primary" />
            {dict.sources.googleLayerTitle}
          </h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">{dict.sources.googleLayerBody}</p>
          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
            <span className="chip">GOOGLE_API_KEY</span>
            <span className="chip">GOOGLE_CSE_ID</span>
            <span className={`chip ${meta.googleEnabled ? 'border-primary/30 text-primary' : ''}`}>
              {meta.googleEnabled ? dict.sources.live : dict.common.no}
            </span>
          </div>
        </div>
        <div className="surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <StoreIcon className="h-4 w-4 text-primary" />
            {dict.sources.policyTitle}
          </h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">{dict.sources.policyBody}</p>
          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
            <span className="chip">{dict.sources.directSearch}: {liveCount}</span>
            <span className="chip">{dict.sources.googleSearch}: {deepLinkCount}</span>
          </div>
        </div>
      </section>

      <Disclaimer />
    </main>
  );
}
