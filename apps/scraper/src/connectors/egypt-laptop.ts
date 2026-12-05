import type { Category, RawListing, SourceConnector } from '@egy/shared';
import { detectCondition, normalizeCategory, normalizeCity, parsePrice } from '@egy/shared';
import { fetchHtml } from '../lib/http';
import { load } from 'cheerio';

export function parseEgyptLaptopResults(html: string, sourceUrl: string): RawListing[] {
  const $ = load(html);
  const items = $('article, .product, .listing, .card').toArray();
  return items.map((item, index) => {
    const element = $(item);
    const title = element.find('h2, h3, .product-name, .title, .product-title').first().text().trim();
    const priceText = element.find('.price, .product-price, [class*="price"], .price-tag').first().text().trim();
    const priceEgp = priceText ? parsePrice(priceText) : null;
    const url = element.find('a').first().attr('href') ?? sourceUrl;
    const resolvedUrl = url.startsWith('http') ? url : `https://www.egyptlaptop.com${url}`;
    const cleanTitle = title || `Egypt Laptop listing ${index + 1}`;
    const condition = detectCondition(cleanTitle);
    const city = normalizeCity(element.find('.city, .location, .address').first().text().trim() || undefined);
    return {
      sourceId: 'egypt-laptop',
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

export const egyptLaptopConnector: SourceConnector = {
  id: 'egypt-laptop',
  name: 'Egypt Laptop',
  type: 'store',
  condition: 'used',
  rateLimitMs: 8000,
  search: async (query: string): Promise<RawListing[]> => {
    const html = await fetchHtml(`https://www.egyptlaptop.com/search?q=${encodeURIComponent(query)}`);
    return parseEgyptLaptopResults(html, `https://www.egyptlaptop.com/search?q=${encodeURIComponent(query)}`);
  },
  crawl: async function* (category: Category) {
    const html = await fetchHtml(`https://www.egyptlaptop.com/search?q=${encodeURIComponent(category)}`);
    for (const listing of parseEgyptLaptopResults(html, `https://www.egyptlaptop.com/search?q=${encodeURIComponent(category)}`)) {
      yield listing;
    }
  },
  buildDeepLink: (query: string): string => `https://www.egyptlaptop.com/search?q=${encodeURIComponent(query)}`,
};
