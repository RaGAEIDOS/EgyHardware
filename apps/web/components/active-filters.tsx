import Link from 'next/link';
import type { Dictionary, Lang } from '@/lib/i18n/config';
import { CATEGORY_LABELS } from '@/lib/categories';
import type { MarketSearchFilters } from '@/lib/market/types';
import { searchHref } from '@/lib/market/params';
import { getSourceName } from '@/lib/market/sources';
import { formatCity } from '@/lib/market/cities';
import { CloseIcon } from './icons';

export function ActiveFilters({
  filters,
  dict,
  lang,
  basePath = '/results',
}: {
  filters: MarketSearchFilters;
  dict: Dictionary;
  lang: Lang;
  basePath?: string;
}) {
  const chips: Array<{ key: string; label: string; href: string }> = [];
  const clear = (overrides: Partial<MarketSearchFilters>) =>
    searchHref(basePath, filters, { ...overrides, page: 1 });

  if (filters.q) chips.push({ key: 'q', label: filters.q, href: clear({ q: '' }) });
  if (filters.category)
    chips.push({
      key: 'category',
      label:
        lang === 'ar'
          ? CATEGORY_LABELS[filters.category]?.ar ?? filters.category
          : CATEGORY_LABELS[filters.category]?.en ?? filters.category,
      href: clear({ category: undefined }),
    });
  if (filters.condition)
    chips.push({
      key: 'condition',
      label:
        filters.condition === 'new'
          ? dict.conditions.new
          : filters.condition === 'used'
            ? dict.conditions.used
            : dict.conditions.openBox,
      href: clear({ condition: undefined }),
    });
  if (filters.source)
    chips.push({
      key: 'source',
      label: getSourceName(filters.source, lang),
      href: clear({ source: undefined }),
    });
  if (filters.city)
    chips.push({
      key: 'city',
      label: formatCity(filters.city, lang) ?? filters.city,
      href: clear({ city: undefined }),
    });
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const label = `${filters.minPrice ?? 0} – ${filters.maxPrice ?? '∞'}`;
    chips.push({ key: 'price', label, href: clear({ minPrice: undefined, maxPrice: undefined }) });
  }
  if (filters.availability)
    chips.push({
      key: 'availability',
      label: filters.availability === 'in-stock' ? dict.results.inStockOnly : dict.results.outOfStockOnly,
      href: clear({ availability: undefined }),
    });

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] font-semibold text-muted-foreground">{dict.results.activeFilters}:</span>
      {chips.map((chip) => (
        <Link
          key={chip.key}
          href={chip.href}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
        >
          {chip.label}
          <CloseIcon className="h-3 w-3" />
        </Link>
      ))}
      <Link href={basePath} className="text-[11px] font-semibold text-primary hover:underline">
        {dict.results.clearFilters}
      </Link>
    </div>
  );
}
