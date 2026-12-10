import Link from 'next/link';
import type { Dictionary, Lang } from '@/lib/i18n/config';
import { CATEGORIES, CATEGORY_LABELS } from '@/lib/categories';
import type { MarketSearchFilters, SearchFacets } from '@/lib/market/types';
import { EGYPT_GOVERNORATES, GOVERNORATE_NAMES, formatCity } from '@/lib/market/cities';
import { getSourceName } from '@/lib/market/sources';
import { buildSearchQuery, searchHref } from '@/lib/market/params';
import { SlidersIcon } from './icons';

interface ResultsFiltersProps {
  facets: SearchFacets;
  filters: MarketSearchFilters;
  dict: Dictionary;
  lang: Lang;
  basePath?: string;
  lockedCategory?: string;
}

const AVAILABILITY = ['in-stock', 'out-of-stock'] as const;

function FilterForm({
  facets,
  filters,
  dict,
  lang,
  basePath = '/results',
  lockedCategory,
}: ResultsFiltersProps) {
  const selectClass =
    'mt-1 h-10 w-full rounded-lg border border-border bg-background px-2.5 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10';
  const labelClass = 'block text-xs font-semibold text-muted-foreground';
  const clearHref = searchHref(basePath, {}, { q: filters.q });
  const cityCounts = new Map(facets.cities.map((city) => [city.value, city.count]));
  const cityOptions = [
    ...EGYPT_GOVERNORATES.map((governorate) => ({
      value: governorate.en,
      count: cityCounts.get(governorate.en) ?? 0,
    })),
    ...facets.cities.filter((city) => !GOVERNORATE_NAMES.has(city.value)),
  ];

  return (
    <form action={basePath} method="get" className="space-y-4">
      {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
      {lockedCategory ? <input type="hidden" name="category" value={lockedCategory} /> : null}

      <div>
        <label className={labelClass} htmlFor="filter-category">
          {dict.results.category}
        </label>
        <select id="filter-category" name="category" defaultValue={filters.category ?? ''} className={selectClass} disabled={Boolean(lockedCategory)}>
          <option value="">{dict.results.allCategories}</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {lang === 'ar' ? CATEGORY_LABELS[category].ar : CATEGORY_LABELS[category].en}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass} htmlFor="filter-condition">
          {dict.results.condition}
        </label>
        <select id="filter-condition" name="condition" defaultValue={filters.condition ?? ''} className={selectClass}>
          <option value="">{dict.results.allConditions}</option>
          <option value="new">{dict.conditions.new}</option>
          <option value="used">{dict.conditions.used}</option>
          <option value="open-box">{dict.conditions.openBox}</option>
        </select>
      </div>

      <div>
        <label className={labelClass} htmlFor="filter-source">
          {dict.results.source}
        </label>
        <select id="filter-source" name="source" defaultValue={filters.source ?? ''} className={selectClass}>
          <option value="">{dict.results.allSources}</option>
          {facets.sources.map((source) => (
            <option key={source.value} value={source.value}>
              {getSourceName(source.value, lang)} ({source.count})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass} htmlFor="filter-city">
          {dict.results.city}
        </label>
        <select id="filter-city" name="city" defaultValue={filters.city ?? ''} className={selectClass}>
          <option value="">{dict.results.allCities}</option>
          {cityOptions.map((city) => (
            <option key={city.value} value={city.value}>
              {formatCity(city.value, lang) ?? city.value}
              {city.count > 0 ? ` (${city.count})` : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelClass} htmlFor="filter-min">
            {dict.results.minPrice}
          </label>
          <input
            id="filter-min"
            name="min"
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={filters.minPrice ?? ''}
            placeholder="0"
            className={selectClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="filter-max">
            {dict.results.maxPrice}
          </label>
          <input
            id="filter-max"
            name="max"
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={filters.maxPrice ?? ''}
            placeholder="—"
            className={selectClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor="filter-availability">
          {dict.results.availability}
        </label>
        <select id="filter-availability" name="availability" defaultValue={filters.availability ?? ''} className={selectClass}>
          <option value="">{dict.results.all}</option>
          {AVAILABILITY.map((value) => (
            <option key={value} value={value}>
              {value === 'in-stock' ? dict.results.inStockOnly : dict.results.outOfStockOnly}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass} htmlFor="filter-sort">
          {dict.results.sort}
        </label>
        <select id="filter-sort" name="sort" defaultValue={filters.sort ?? ''} className={selectClass}>
          <option value="">{dict.results.relevance}</option>
          <option value="cheapest">{dict.results.cheapest}</option>
          <option value="newest">{dict.results.newest}</option>
          <option value="bestDeal">{dict.results.bestDeal}</option>
        </select>
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {dict.results.apply}
        </button>
        <Link
          href={clearHref}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {dict.results.clearFilters}
        </Link>
      </div>
      <p className="text-[11px] leading-5 text-muted-foreground">{buildSearchQuery(filters) ? dict.results.activeFilters : dict.disclaimer.text}</p>
    </form>
  );
}

export function ResultsFilters(props: ResultsFiltersProps) {
  const { dict } = props;
  return (
    <>
      <details className="surface mb-4 overflow-hidden lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-bold">
          <span className="inline-flex items-center gap-2">
            <SlidersIcon className="h-4 w-4 text-primary" />
            {dict.results.filters}
          </span>
          <span className="text-xs font-medium text-muted-foreground">{dict.results.apply}</span>
        </summary>
        <div className="border-t border-border/70 p-4">
          <FilterForm {...props} />
        </div>
      </details>

      <aside className="hidden lg:block">
        <div className="surface sticky top-24 p-4">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold">
            <SlidersIcon className="h-4 w-4 text-primary" />
            {dict.results.filters}
          </h2>
          <FilterForm {...props} />
        </div>
      </aside>
    </>
  );
}
