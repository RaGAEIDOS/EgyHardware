import Link from 'next/link';
import type { Dictionary } from '@/lib/i18n/config';
import type { MarketSearchFilters } from '@/lib/market/types';
import { searchHref } from '@/lib/market/params';
import { cn } from '@/lib/utils';

const SORTS = [
  { value: 'relevance', key: 'relevance' },
  { value: 'cheapest', key: 'cheapest' },
  { value: 'newest', key: 'newest' },
  { value: 'bestDeal', key: 'bestDeal' },
] as const;

export function SortTabs({
  filters,
  dict,
  basePath = '/results',
}: {
  filters: MarketSearchFilters;
  dict: Dictionary;
  basePath?: string;
}) {
  const current = filters.sort ?? (filters.q ? 'relevance' : 'cheapest');
  return (
    <nav className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-full border border-border/70 bg-card p-1">
      <span className="hidden shrink-0 px-2 text-[11px] font-semibold text-muted-foreground sm:block">{dict.results.sort}:</span>
      {SORTS.map((sort) => (
        <Link
          key={sort.value}
          href={searchHref(basePath, filters, { sort: sort.value, page: 1 })}
          aria-current={current === sort.value ? 'page' : undefined}
          className={cn(
            'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
            current === sort.value
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
          )}
        >
          {dict.results[sort.key]}
        </Link>
      ))}
    </nav>
  );
}
