import type { Category, RawListing, SourceConnector } from '@egy/shared';
import { detectCondition, normalizeCategory, normalizeCity, parsePrice } from '@egy/shared';
import { fetchHtml } from '../lib/http';
import { load } from 'cheerio';
import { logger } from '../logger';

export function parseDubizzleSearchResults(html: string, sourceUrl: string): RawListing[] {
  const $ = load(html);
  const items = $('div, article, .listing, .item').toArray();
  return items.map((item, index) => {
    const element = $(item);
    const title = element.find('h2, h3, .title, .product-title').first().text().trim();
    const priceText = element.find('.price, .item-price, [class*="price"]').first().text().trim();
    const priceEgp = priceText ? parsePrice(priceText) : null;
    const url = element.find('a').first().attr('href') ?? sourceUrl;
    const resolvedUrl = url.startsWith('http') ? url : `https://www.dubizzle.com.eg${url}`;
    const cleanTitle = title || `Dubizzle Egypt listing ${index + 1}`;
    const condition = detectCondition(cleanTitle);
    const city = normalizeCity(element.find('.city, .location, .address').first().text().trim() || undefined);
    return {
      sourceId: 'dubizzle-eg',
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

function buildDeepLink(query: string): string {
  return `https://www.dubizzle.com.eg/?q=${encodeURIComponent(query)}`;
}

export const dubizzleConnector: SourceConnector = {
  id: 'dubizzle-eg',
  name: 'Dubizzle Egypt',
  type: 'classified',
  condition: 'used',
  rateLimitMs: 10000,
  status: 'limited',
  search: async (query: string): Promise<RawListing[]> => {
    const sourceUrl = buildDeepLink(query);
    try {
      const html = await fetchHtml(sourceUrl);
      return parseDubizzleSearchResults(html, sourceUrl);
    } catch (error) {
      // Anti-bot protection: degrade gracefully to deep-link results, never bypass.
      logger.warn({ event: 'dubizzle_degraded', query, error: error instanceof Error ? error.message : String(error) });
      return [
        {
          sourceId: 'dubizzle-eg',
          externalId: sourceUrl,
          url: sourceUrl,
          title: `${query} — Dubizzle Egypt (search)`,
          priceEgp: null,
          condition: 'used',
          city: null,
          governororate: null,
          thumbnailUrl: null,
          firstSeen: new Date(),
          lastSeen: new Date(),
        },
      ];
    }
  },
  crawl: async function* (category: Category) {
    const sourceUrl = buildDeepLink(String(category));
    try {
      const html = await fetchHtml(sourceUrl);
      for (const listing of parseDubizzleSearchResults(html, sourceUrl)) {
        yield listing;
      }
    } catch (error) {
      logger.warn({ event: 'dubizzle_crawl_degraded', category, error: error instanceof Error ? error.message : String(error) });
      yield {
        sourceId: 'dubizzle-eg',
        externalId: sourceUrl,
        url: sourceUrl,
        title: `${category} — Dubizzle Egypt (search)`,
        priceEgp: null,
        condition: 'used',
        city: null,
        governororate: null,
        thumbnailUrl: null,
        firstSeen: new Date(),
        lastSeen: new Date(),
      };
    }
  },
  buildDeepLink: (query: string): string => buildDeepLink(query),
};
