import type { Category, RawListing, SourceConnector } from '@egy/shared';
import { detectCondition, normalizeCategory, normalizeCity, parsePrice } from '@egy/shared';
import { fetchHtml } from '../lib/http';
import { load } from 'cheerio';

export function parseSigmaComputerResults(html: string, sourceUrl: string): RawListing[] {
  const $ = load(html);
  const items = $('article, .product, .card').toArray();
  return items.map((item, index) => {
    const element = $(item);
    const title = element.find('h2, h3, .product-name, .title').first().text().trim();
    const priceText = element.find('.price, .product-price, [class*="price"]').first().text().trim();
    const priceEgp = priceText ? parsePrice(priceText) : null;
    const url = element.find('a').first().attr('href') ?? sourceUrl;
    const resolvedUrl = url.startsWith('http') ? url : `https://www.sigma-computer.com${url}`;
    const cleanTitle = title || `Sigma Computer listing ${index + 1}`;
    const condition = detectCondition(cleanTitle);
    const city = normalizeCity(element.find('.city, .location, .address').first().text().trim() || undefined);
    return {
      sourceId: 'sigma-computer',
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

export const sigmaComputerConnector: SourceConnector = {
  id: 'sigma-computer',
  name: 'Sigma Computer',
  type: 'store',
  condition: 'new',
  rateLimitMs: 8000,
  search: async (query: string): Promise<RawListing[]> => {
    const html = await fetchHtml(`https://www.sigma-computer.com/en/search?q=${encodeURIComponent(query)}`);
    return parseSigmaComputerResults(html, `https://www.sigma-computer.com/en/search?q=${encodeURIComponent(query)}`);
  },
  crawl: async function* (category: Category) {
    const html = await fetchHtml(`https://www.sigma-computer.com/en/search?q=${encodeURIComponent(category)}`);
    for (const listing of parseSigmaComputerResults(html, `https://www.sigma-computer.com/en/search?q=${encodeURIComponent(category)}`)) {
      yield listing;
    }
  },
  buildDeepLink: (query: string): string => `https://www.sigma-computer.com/en/search?q=${encodeURIComponent(query)}`,
};
