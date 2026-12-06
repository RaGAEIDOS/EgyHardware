import type { Dictionary, Lang } from '@/lib/i18n/config';
import { sourceLinksForQuery } from '@/lib/market/sources';
import { ExternalLinkIcon, GlobeIcon, SearchIcon } from './icons';

export function SourceSearchLinks({
  query,
  dict,
  lang,
  limit = 8,
  title,
  subtitle,
}: {
  query: string;
  dict: Dictionary;
  lang: Lang;
  limit?: number;
  title?: string;
  subtitle?: string;
}) {
  const links = sourceLinksForQuery(query || (lang === 'ar' ? 'قطع كمبيوتر' : 'PC parts'), limit);
  if (links.length === 0) return null;

  return (
    <section className="surface mt-8 p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-2">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <GlobeIcon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-sm font-bold">{title ?? dict.results.sourceLinksTitle}</h2>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{subtitle ?? dict.results.sourceLinksSubtitle}</p>
        </div>
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {links.map(({ source, url, googleUrl }) => (
          <div
            key={source.id}
            className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/50 px-3 py-2"
          >
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold">{lang === 'ar' ? source.nameAr : source.name}</span>
              <span className="block text-[10px] text-muted-foreground">
                {source.access === 'deep-link'
                  ? dict.sourceAccess.deepLink
                  : source.access === 'public-api'
                    ? dict.sourceAccess.publicApi
                    : source.access === 'public-pages'
                      ? dict.sourceAccess.publicPages
                      : dict.sourceAccess.googleIndex}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={`${dict.results.searchInSource} ${source.name}`}
                title={`${dict.results.searchInSource} ${source.name}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:text-primary"
              >
                <SearchIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href={googleUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={`${dict.results.googleIt} ${source.name}`}
                title={dict.results.googleIt}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:text-primary"
              >
                <ExternalLinkIcon className="h-3.5 w-3.5" />
              </a>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
