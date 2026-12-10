import catalogData from './catalog.json';
import type { CategoryKey } from '@/lib/categories';
import { assessOverprice, median } from '@/lib/deal';
import type { DealLabel } from '@/lib/deal';
import {
  inferConditionFromQuery,
  matchesMarketQuery,
  productDisplayName,
  productKey,
  searchScore,
  slugify,
} from './normalize';
import type {
  CatalogFile,
  CatalogMeta,
  MarketCondition,
  MarketListing,
  MarketProduct,
  MarketSearchFilters,
  MarketSearchResult,
  ProductGroupSummary,
  SearchFacets,
} from './types';

const catalog = catalogData as unknown as CatalogFile;
const listings = catalog.listings;

const productIndex = new Map<string, MarketListing[]>();
const priceIndex = new Map<string, MarketListing[]>();
let productCache: MarketProduct[] | null = null;

for (const listing of listings) {
  const key = productKey(listing);
  if (!key) continue;
  const group = productIndex.get(key);
  if (group) group.push(listing);
  else productIndex.set(key, [listing]);
}

/**
 * Price comparison groups GPUs by chip model only: an ASUS RTX 3060 competes
 * with an MSI RTX 3060. Product pages keep their brand+model grouping.
 */
function priceComparisonKey(listing: MarketListing): string | null {
  if (!listing.model) return null;
  if (listing.category === 'GPU') return slugify(listing.model);
  return productKey(listing);
}

for (const listing of listings) {
  const key = priceComparisonKey(listing);
  if (!key) continue;
  const group = priceIndex.get(key);
  if (group) group.push(listing);
  else priceIndex.set(key, [listing]);
}

export function getCatalog(): CatalogFile {
  return catalog;
}

export function getCatalogMeta(): CatalogMeta {
  return catalog.meta;
}

export function getAllListings(): MarketListing[] {
  return listings;
}

export function getListingById(id: string): MarketListing | undefined {
  return listings.find((listing) => listing.id === id);
}

export function getListingsByIds(ids: string[]): MarketListing[] {
  const wanted = new Set(ids);
  return listings.filter((listing) => wanted.has(listing.id));
}

function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

function sourceFacet(items: MarketListing[]): SearchFacets['sources'] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const listing of items) {
    const current = counts.get(listing.sourceId);
    if (current) current.count += 1;
    else counts.set(listing.sourceId, { label: listing.sourceName, count: 1 });
  }
  return [...counts.entries()]
    .map(([value, entry]) => ({ value, label: entry.label, count: entry.count }))
    .sort((a, b) => b.count - a.count);
}

function valueFacet(items: MarketListing[], pick: (listing: MarketListing) => string | null): Array<{ value: string; count: number }> {
  const counts = new Map<string, number>();
  for (const listing of items) {
    const value = pick(listing);
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
}

function sortListings(items: MarketListing[], sort: MarketSearchFilters['sort'], query: string): MarketListing[] {
  const available = (listing: MarketListing) => (listing.availability === 'in-stock' ? 0 : 1);
  const alexandria = (listing: MarketListing) => (listing.city === 'Alexandria' ? 0 : 1);
  return [...items].sort((a, b) => {
    if (sort === 'newest') {
      return new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime() || b.lastChecked.localeCompare(a.lastChecked);
    }
    if (sort === 'bestDeal') {
      const ratioA = dealRatioForListing(a);
      const ratioB = dealRatioForListing(b);
      if (ratioA === null && ratioB === null) return available(a) - available(b);
      if (ratioA === null) return 1;
      if (ratioB === null) return -1;
      return ratioA - ratioB || available(a) - available(b);
    }
    if (sort === 'relevance') {
      const scoreA = searchScore(a, query);
      const scoreB = searchScore(b, query);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return alexandria(a) - alexandria(b) || available(a) - available(b) || (a.priceEgp ?? Number.POSITIVE_INFINITY) - (b.priceEgp ?? Number.POSITIVE_INFINITY);
    }
    return available(a) - available(b) || alexandria(a) - alexandria(b) || (a.priceEgp ?? Number.POSITIVE_INFINITY) - (b.priceEgp ?? Number.POSITIVE_INFINITY);
  });
}

export function searchListings(filters: MarketSearchFilters = {}): MarketSearchResult {
  const q = (filters.q ?? '').trim();
  const inferredCondition = filters.condition ? null : inferConditionFromQuery(q);
  const condition = filters.condition || inferredCondition || '';
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 18));

  const preFacet = listings.filter((listing) => {
    if (filters.category && listing.category !== filters.category) return false;
    if (condition && listing.condition !== condition) return false;
    if (filters.city && listing.city !== filters.city) return false;
    if (filters.minPrice !== undefined && (listing.priceEgp === null || listing.priceEgp < filters.minPrice)) return false;
    if (filters.maxPrice !== undefined && (listing.priceEgp === null || listing.priceEgp > filters.maxPrice)) return false;
    if (filters.availability === 'in-stock' && listing.availability !== 'in-stock') return false;
    if (filters.availability === 'out-of-stock' && listing.availability !== 'out-of-stock') return false;
    if (q && !matchesMarketQuery(listing, q)) return false;
    return true;
  });

  const filtered = filters.source ? preFacet.filter((listing) => listing.sourceId === filters.source || listing.sourceName === filters.source) : preFacet;
  const sorted = sortListings(filtered, filters.sort ?? (q ? 'relevance' : 'cheapest'), q);
  const pageItems = paginate(sorted, page, pageSize);
  const prices = filtered.map((listing) => listing.priceEgp).filter((price): price is number => price !== null);

  const facets: SearchFacets = {
    categories: valueFacet(preFacet, (listing) => listing.category),
    conditions: valueFacet(preFacet, (listing) => listing.condition),
    sources: sourceFacet(preFacet),
    cities: valueFacet(preFacet, (listing) => listing.city),
  };

  return {
    listings: pageItems,
    total: filtered.length,
    page,
    pageSize,
    facets,
    googleEnabled: catalog.meta.googleEnabled,
    lastUpdated: catalog.meta.generatedAt,
    liveCount: 0,
    catalogCount: catalog.meta.total,
    query: q,
    stats: {
      total: catalog.meta.total,
      used: catalog.meta.used,
      new: catalog.meta.new,
      sources: new Set(listings.map((listing) => listing.sourceId)).size,
      inStock: catalog.meta.inStock,
      medianPrice: median(prices),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export function dealRatioForListing(listing: MarketListing): number | null {
  if (listing.priceEgp === null) return null;
  const key = priceComparisonKey(listing);
  if (!key) return null;
  const peers = (priceIndex.get(key) ?? []).filter(
    (peer) => peer.condition === listing.condition && peer.priceEgp !== null && peer.id !== listing.id,
  );
  if (peers.length < 1) return null;
  const med = median(peers.map((peer) => peer.priceEgp as number));
  if (med === null || med === 0) return null;
  return listing.priceEgp / med;
}

export function assessMarketDeal(listing: MarketListing): DealLabel | null {
  const key = priceComparisonKey(listing);
  const peers = key ? (priceIndex.get(key) ?? []).filter((peer) => peer.id !== listing.id) : [];
  const overprice = assessOverprice(listing, peers);
  if (overprice.verdict) return overprice.verdict;

  const ratio = dealRatioForListing(listing);
  if (ratio === null) return null;
  if (ratio <= 0.55) return 'scam';
  if (ratio <= 0.82) return 'good-deal';
  return 'normal';
}

function buildProduct(slug: string, group: MarketListing[]): MarketProduct | null {
  const priced = group.filter((listing) => listing.priceEgp !== null);
  if (priced.length === 0) return null;
  const sorted = [...priced].sort((a, b) => (a.priceEgp as number) - (b.priceEgp as number));
  const prices = sorted.map((listing) => listing.priceEgp as number);
  const med = median(prices);
  if (med === null) return null;

  const inStock = sorted.filter((listing) => listing.availability === 'in-stock');
  const bestOffer = (inStock[0] ?? sorted[0]) as MarketListing;
  const newPrices = sorted.filter((listing) => listing.condition === 'new').map((listing) => listing.priceEgp as number);
  const usedPrices = sorted.filter((listing) => listing.condition === 'used').map((listing) => listing.priceEgp as number);
  const first = sorted[0];
  const sources = [...new Set(group.map((listing) => listing.sourceName))];
  const conditions = [...new Set(group.map((listing) => listing.condition))];
  const history = [
    ...sorted
      .filter((listing) => listing.previousPriceEgp !== null)
      .map((listing) => ({ priceEgp: listing.previousPriceEgp as number, recordedAt: listing.priceChangedAt ?? listing.lastSeen })),
    ...sorted.map((listing) => ({ priceEgp: listing.priceEgp as number, recordedAt: listing.lastSeen })),
  ].sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());

  return {
    slug,
    name: productDisplayName(first),
    category: first.category as CategoryKey,
    brand: first.brand,
    model: first.model,
    imageUrl: group.find((listing) => listing.imageUrl)?.imageUrl ?? null,
    specs: group.find((listing) => listing.specs)?.specs ?? null,
    offers: sorted.map((listing) => ({ ...listing, dealRatio: dealRatioForListing(listing) })),
    sources,
    conditions,
    minPriceEgp: prices[0],
    medianPriceEgp: Math.round(med),
    maxPriceEgp: prices[prices.length - 1],
    bestOffer: { ...bestOffer, dealRatio: dealRatioForListing(bestOffer) },
    newMinPriceEgp: newPrices.length > 0 ? Math.min(...newPrices) : null,
    usedMinPriceEgp: usedPrices.length > 0 ? Math.min(...usedPrices) : null,
    history: history.slice(-12),
    lastUpdated: group
      .map((listing) => listing.lastChecked)
      .sort()
      .slice(-1)[0] ?? catalog.meta.generatedAt,
  };
}

function ensureProducts(): MarketProduct[] {
  if (productCache) return productCache;
  const products: MarketProduct[] = [];
  for (const [key, group] of productIndex.entries()) {
    if (group.length < 2) continue;
    if (!group.some((listing) => listing.availability === 'in-stock')) continue;
    const product = buildProduct(key, group);
    if (product) products.push(product);
  }
  products.sort((a, b) => b.offers.length - a.offers.length || a.minPriceEgp - b.minPriceEgp);
  productCache = products;
  return products;
}

export function getProducts(): MarketProduct[] {
  return ensureProducts();
}

export function getProductBySlug(slug: string): MarketProduct | undefined {
  return ensureProducts().find((product) => product.slug === slug);
}

export function getProductSummaries(limit = 12): ProductGroupSummary[] {
  return ensureProducts()
    .slice(0, limit)
    .map((product) => ({
      slug: product.slug,
      name: product.name,
      category: product.category,
      brand: product.brand,
      model: product.model,
      imageUrl: product.imageUrl,
      offers: product.offers.length,
      minPriceEgp: product.minPriceEgp,
      maxPriceEgp: product.maxPriceEgp,
      usedMinPriceEgp: product.usedMinPriceEgp,
      newMinPriceEgp: product.newMinPriceEgp,
      sources: product.sources,
      lastUpdated: product.lastUpdated,
    }));
}

export function getRelatedProducts(product: MarketProduct, limit = 4): ProductGroupSummary[] {
  return ensureProducts()
    .filter((entry) => entry.slug !== product.slug && entry.category === product.category)
    .slice(0, limit)
    .map((entry) => ({
      slug: entry.slug,
      name: entry.name,
      category: entry.category,
      brand: entry.brand,
      model: entry.model,
      imageUrl: entry.imageUrl,
      offers: entry.offers.length,
      minPriceEgp: entry.minPriceEgp,
      maxPriceEgp: entry.maxPriceEgp,
      usedMinPriceEgp: entry.usedMinPriceEgp,
      newMinPriceEgp: entry.newMinPriceEgp,
      sources: entry.sources,
      lastUpdated: entry.lastUpdated,
    }));
}

export function findProductByListing(listing: MarketListing): MarketProduct | undefined {
  const key = productKey(listing);
  if (!key) return undefined;
  return getProductBySlug(key);
}

export function productSlugForListing(listing: MarketListing): string | null {
  const key = productKey(listing);
  if (!key) return null;
  const product = getProductBySlug(key);
  return product ? product.slug : null;
}

/* ------------------------------------------------------------------ */
/* Deals, stats and categories                                         */
/* ------------------------------------------------------------------ */

export function getDealListings(limit = 6): MarketListing[] {
  return listings
    .filter((listing) => listing.priceEgp !== null && listing.availability === 'in-stock' && listing.imageUrl)
    .map((listing) => ({ listing, ratio: dealRatioForListing(listing), label: assessMarketDeal(listing) }))
    .filter((entry) => entry.ratio !== null && entry.label === 'good-deal')
    .sort((a, b) => (a.ratio as number) - (b.ratio as number))
    .slice(0, limit)
    .map((entry) => entry.listing);
}

export function getNewListings(limit = 8): MarketListing[] {
  return [...listings]
    .filter((listing) => listing.isNew && listing.imageUrl && listing.priceEgp !== null)
    .sort((a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime())
    .slice(0, limit);
}

export function getUsedListings(limit = 12): MarketListing[] {
  return listings
    .filter((listing) => listing.condition === 'used' && listing.availability === 'in-stock' && listing.priceEgp !== null)
    .sort((a, b) => (a.priceEgp as number) - (b.priceEgp as number))
    .slice(0, limit);
}

export interface HomeStats {
  total: number;
  used: number;
  new: number;
  openBox: number;
  sources: number;
  inStock: number;
  outOfStock: number;
  newThisRun: number;
  removedThisRun: number;
  lastUpdated: string;
  products: number;
  medianPrice: number | null;
}

export function getHomeStats(): HomeStats {
  const prices = listings.map((listing) => listing.priceEgp).filter((price): price is number => price !== null);
  return {
    total: catalog.meta.total,
    used: catalog.meta.used,
    new: catalog.meta.new,
    openBox: catalog.meta.openBox,
    sources: new Set(listings.map((listing) => listing.sourceId)).size,
    inStock: catalog.meta.inStock,
    outOfStock: catalog.meta.outOfStock,
    newThisRun: catalog.meta.newThisRun,
    removedThisRun: catalog.meta.removedThisRun,
    lastUpdated: catalog.meta.generatedAt,
    products: ensureProducts().length,
    medianPrice: median(prices),
  };
}

export interface CategoryStats {
  category: CategoryKey | 'Other';
  total: number;
  used: number;
  new: number;
  inStock: number;
  minPrice: number | null;
  medianPrice: number | null;
  maxPrice: number | null;
}

export function getCategoryStats(category: CategoryKey | 'Other'): CategoryStats {
  const items = listings.filter((listing) => listing.category === category);
  const prices = items.map((listing) => listing.priceEgp).filter((price): price is number => price !== null);
  return {
    category,
    total: items.length,
    used: items.filter((listing) => listing.condition === 'used').length,
    new: items.filter((listing) => listing.condition === 'new').length,
    inStock: items.filter((listing) => listing.availability === 'in-stock').length,
    minPrice: prices.length > 0 ? Math.min(...prices) : null,
    medianPrice: median(prices),
    maxPrice: prices.length > 0 ? Math.max(...prices) : null,
  };
}

export interface SourceCatalogStats {
  sourceId: string;
  listings: number;
  used: number;
  new: number;
  inStock: number;
  outOfStock: number;
  minPrice: number | null;
  lastChecked: string | null;
}

export function getSourceCatalogStats(): Map<string, SourceCatalogStats> {
  const map = new Map<string, SourceCatalogStats>();
  for (const listing of listings) {
    const current = map.get(listing.sourceId) ?? {
      sourceId: listing.sourceId,
      listings: 0,
      used: 0,
      new: 0,
      inStock: 0,
      outOfStock: 0,
      minPrice: null as number | null,
      lastChecked: null as string | null,
    };
    current.listings += 1;
    if (listing.condition === 'used') current.used += 1;
    if (listing.condition === 'new') current.new += 1;
    if (listing.availability === 'in-stock') current.inStock += 1;
    if (listing.availability === 'out-of-stock') current.outOfStock += 1;
    if (listing.priceEgp !== null && (current.minPrice === null || listing.priceEgp < current.minPrice)) current.minPrice = listing.priceEgp;
    if (!current.lastChecked || listing.lastChecked > current.lastChecked) current.lastChecked = listing.lastChecked;
    map.set(listing.sourceId, current);
  }
  return map;
}

export function getBrands(limit = 20): Array<{ name: string; count: number }> {
  const counts = new Map<string, number>();
  for (const listing of listings) {
    if (!listing.brand) continue;
    counts.set(listing.brand, (counts.get(listing.brand) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function getCityStats(): Array<{ city: string; count: number }> {
  const counts = new Map<string, number>();
  for (const listing of listings) {
    if (!listing.city) continue;
    counts.set(listing.city, (counts.get(listing.city) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count);
}

export function categorySlug(category: string): string {
  const map: Record<string, string> = {
    CPU: 'cpu',
    GPU: 'gpu',
    RAM: 'ram',
    Motherboard: 'motherboard',
    SSD: 'ssd',
    HDD: 'hdd',
    PSU: 'psu',
    Case: 'case',
    Cooling: 'cooling',
    Monitor: 'monitor',
    Laptop: 'laptop',
    'Prebuilt PC': 'prebuilt-pc',
    Peripherals: 'peripherals',
  };
  return map[category] ?? slugify(category);
}

export function categoryFromSlug(slug: string): CategoryKey | null {
  const map: Record<string, CategoryKey> = {
    cpu: 'CPU',
    gpu: 'GPU',
    ram: 'RAM',
    motherboard: 'Motherboard',
    ssd: 'SSD',
    hdd: 'HDD',
    psu: 'PSU',
    case: 'Case',
    cooling: 'Cooling',
    monitor: 'Monitor',
    laptop: 'Laptop',
    'prebuilt-pc': 'Prebuilt PC',
    peripherals: 'Peripherals',
  };
  return map[slug] ?? null;
}

export function getConditionLabel(condition: MarketCondition): string {
  if (condition === 'used') return 'مستعمل';
  if (condition === 'open-box') return 'كسر زيرو';
  return 'جديد';
}
