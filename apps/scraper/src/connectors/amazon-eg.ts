import type { Category, RawListing, SourceConnector } from '@egy/shared';
import { detectCondition, normalizeCategory, normalizeCity, parsePrice } from '@egy/shared';
import { fetchHtml } from '../lib/http';
import { load } from 'cheerio';

export interface ParsedAmazonResult {
  title: string;
  priceEgp: number | null;
  city?: string | null;
}

/** Parse Amazon.eg search results HTML into normalized raw listings. */
export function parseAmazonSearchResults(html: string, sourceUrl: string): RawListing[] {
  const $ = load(html);
  const items = $('.result, [data-component-type="s-search-result"]').toArray();
  return items.map((item, index) => {
    const element = $(item);
    const title = element.find('h2, h3, .s-title, .title').first().text().trim();
    const priceText = element.find('.price, .s-price, [data-testid="price"]').first().text().trim();
    const priceEgp = priceText ? parsePrice(priceText) : null;
    const url = element.find('a').first().attr('href') ?? sourceUrl;
    const resolvedUrl = url.startsWith('http') ? url : `https://www.amazon.eg${url}`;
    const cleanTitle = title || `Amazon Egypt listing ${index + 1}`;
    const condition = detectCondition(cleanTitle);
    const city = normalizeCity(element.find('.location, .address').first().text().trim() || undefined);
    return {
      sourceId: 'amazon-eg',
      externalId: resolvedUrl,
      url: resolvedUrl,
      title: cleanTitle,
      priceEgp,
      condition,
      category: normalizeCategory(cleanTitle),
      city,
      governororate: city,
      thumbnailUrl: element.find('img').first().attr('src') ?? null,
      firstSeen: new Date(),
      lastSeen: new Date(),
    } satisfies RawListing;
  });
}

export const amazonEgyptConnector: SourceConnector = {
  id: 'amazon-eg',
  name: 'Amazon Egypt',
  type: 'store',
  condition: 'new',
  rateLimitMs: 5000,
  search: async (query: string): Promise<RawListing[]> => {
    const html = await fetchHtml(`https://www.amazon.eg/s?k=${encodeURIComponent(query)}`);
    return parseAmazonSearchResults(html, `https://www.amazon.eg/s?k=${encodeURIComponent(query)}`);
  },
  crawl: async function* (category: Category) {
    const html = await fetchHtml(`https://www.amazon.eg/s?k=${encodeURIComponent(category)}`);
    for (const listing of parseAmazonSearchResults(html, `https://www.amazon.eg/s?k=${encodeURIComponent(category)}`)) {
      yield listing;
    }
  },
  buildDeepLink: (query: string): string => `https://www.amazon.eg/s?k=${encodeURIComponent(query)}`,
};
