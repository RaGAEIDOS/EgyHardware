import type { MarketSearchFilters } from './types';

export type RawParams = Record<string, string | string[] | undefined>;

export function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

const SORTS = ['relevance', 'cheapest', 'newest', 'bestDeal'] as const;
type SortValue = (typeof SORTS)[number];

function numberParam(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value.replace(/,/g, ''));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function parseSearchFilters(params: RawParams): MarketSearchFilters {
  const q = firstParam(params.q)?.trim() ?? '';
  const sortRaw = firstParam(params.sort) ?? '';
  const sort = (SORTS as readonly string[]).includes(sortRaw) ? (sortRaw as SortValue) : undefined;
  const pageRaw = Number(firstParam(params.page) ?? '1');
  return {
    q,
    category: firstParam(params.category) || undefined,
    condition: firstParam(params.condition) || undefined,
    source: firstParam(params.source) || undefined,
    city: firstParam(params.city) || undefined,
    availability: firstParam(params.availability) || undefined,
    minPrice: numberParam(firstParam(params.min)),
    maxPrice: numberParam(firstParam(params.max)),
    sort,
    page: Number.isFinite(pageRaw) ? Math.max(1, Math.floor(pageRaw)) : 1,
    pageSize: 24,
  };
}

export function buildSearchQuery(filters: MarketSearchFilters, overrides: Partial<MarketSearchFilters> = {}): string {
  const merged = { ...filters, ...overrides };
  const params = new URLSearchParams();
  if (merged.q) params.set('q', merged.q);
  if (merged.category) params.set('category', merged.category);
  if (merged.condition) params.set('condition', merged.condition);
  if (merged.source) params.set('source', merged.source);
  if (merged.city) params.set('city', merged.city);
  if (merged.availability) params.set('availability', merged.availability);
  if (merged.minPrice !== undefined) params.set('min', String(merged.minPrice));
  if (merged.maxPrice !== undefined) params.set('max', String(merged.maxPrice));
  if (merged.sort) params.set('sort', merged.sort);
  if (merged.page && merged.page > 1) params.set('page', String(merged.page));
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function searchHref(basePath: string, filters: MarketSearchFilters, overrides: Partial<MarketSearchFilters> = {}): string {
  return `${basePath}${buildSearchQuery(filters, overrides)}`;
}
