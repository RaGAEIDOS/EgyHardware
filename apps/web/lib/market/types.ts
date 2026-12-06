import type { CategoryKey } from '@/lib/categories';

export type MarketCondition = 'new' | 'used' | 'open-box';
export type MarketAvailability = 'in-stock' | 'out-of-stock' | 'unknown';
export type MarketSourceType = 'store' | 'classified' | 'social';

/** A single normalized hardware listing from any Egyptian source. */
export interface MarketListing {
  id: string;
  sourceId: string;
  sourceName: string;
  sourceNameAr: string;
  sourceType: MarketSourceType;
  title: string;
  url: string;
  category: CategoryKey | 'Other';
  condition: MarketCondition;
  priceEgp: number | null;
  city: string | null;
  imageUrl: string | null;
  brand: string | null;
  model: string | null;
  specs: string | null;
  socket: string | null;
  ramType: string | null;
  wattage: number | null;
  formFactor: string | null;
  capacityGb: number | null;
  seller: string | null;
  availability: MarketAvailability;
  firstSeen: string;
  lastSeen: string;
  lastChecked: string;
  previousPriceEgp: number | null;
  priceChangedAt: string | null;
  isNew: boolean;
  isLive: boolean;
}

export interface CatalogSourceMeta {
  sourceId: string;
  name: string;
  nameAr: string;
  listings: number;
  inStock: number;
  outOfStock: number;
  status: 'ok' | 'partial' | 'failed' | 'deep-link';
  error?: string;
  durationMs?: number;
}

export interface CatalogMeta {
  version: number;
  generatedAt: string;
  total: number;
  inStock: number;
  outOfStock: number;
  used: number;
  new: number;
  openBox: number;
  newThisRun: number;
  removedThisRun: number;
  priceChanges: number;
  googleEnabled: boolean;
  sources: CatalogSourceMeta[];
  categories: Record<string, number>;
}

export interface CatalogFile {
  meta: CatalogMeta;
  listings: MarketListing[];
}

export interface MarketSearchFilters {
  q?: string;
  category?: string;
  condition?: string;
  source?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  availability?: string;
  sort?: 'relevance' | 'cheapest' | 'newest' | 'bestDeal';
  page?: number;
  pageSize?: number;
}

export interface SearchFacets {
  categories: Array<{ value: string; count: number }>;
  conditions: Array<{ value: string; count: number }>;
  sources: Array<{ value: string; label: string; count: number }>;
  cities: Array<{ value: string; count: number }>;
}

export interface MarketSearchResult {
  listings: MarketListing[];
  total: number;
  page: number;
  pageSize: number;
  facets: SearchFacets;
  googleEnabled: boolean;
  lastUpdated: string;
  liveCount: number;
  catalogCount: number;
  query: string;
  stats: {
    total: number;
    used: number;
    new: number;
    sources: number;
    inStock: number;
    medianPrice: number | null;
  };
}

export interface ProductOffer extends MarketListing {
  dealRatio: number | null;
}

export interface MarketProduct {
  slug: string;
  name: string;
  category: CategoryKey;
  brand: string | null;
  model: string | null;
  imageUrl: string | null;
  specs: string | null;
  offers: ProductOffer[];
  sources: string[];
  conditions: MarketCondition[];
  minPriceEgp: number;
  medianPriceEgp: number;
  maxPriceEgp: number;
  bestOffer: ProductOffer;
  newMinPriceEgp: number | null;
  usedMinPriceEgp: number | null;
  history: Array<{ priceEgp: number; recordedAt: string }>;
  lastUpdated: string;
}

export interface ProductGroupSummary {
  slug: string;
  name: string;
  category: CategoryKey;
  brand: string | null;
  model: string | null;
  imageUrl: string | null;
  offers: number;
  minPriceEgp: number;
  maxPriceEgp: number;
  usedMinPriceEgp: number | null;
  newMinPriceEgp: number | null;
  sources: string[];
  lastUpdated: string;
}

export interface SourceSearchLink {
  source: import('./sources').SourceDefinition;
  url: string;
  googleUrl: string;
}
