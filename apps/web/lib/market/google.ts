import type { MarketListing, MarketSourceType } from './types';
import { detectCategory, detectCondition, normalizeCity, parseBrand, parseModel, parseSpecs, slugify, stableId } from './normalize';
import { sourceForDomain } from './sources';

const DISCOVERY_SOURCE_ID = 'google-discovery';

export interface GoogleSearchResult {
  listings: MarketListing[];
  error: string | null;
  enabled: boolean;
}

export function isGoogleEnabled(): boolean {
  return Boolean(process.env.GOOGLE_API_KEY && process.env.GOOGLE_CSE_ID);
}

function priceFromSnippet(snippet: string): number | null {
  const text = snippet.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  const match = text.match(/(\d[\d.,\s]{2,})\s*(?:egp|جنيه|ج\.م|le\b)/i);
  if (!match) return null;
  const normalized = match[1].replace(/,/g, '').replace(/\s+/g, '');
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : null;
}

function sourceTypeForDomain(domain: string): MarketSourceType {
  return /opensooq|dubizzle|yojad|olx|classified|marketplace/i.test(domain) ? 'classified' : 'store';
}

function decodeHtml(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

export async function searchGoogle(query: string, limit = 10): Promise<GoogleSearchResult> {
  if (!isGoogleEnabled()) {
    return { listings: [], error: null, enabled: false };
  }

  const apiKey = process.env.GOOGLE_API_KEY as string;
  const cseId = process.env.GOOGLE_CSE_ID as string;
  const searchQuery = /مصر|egypt/i.test(query) ? query : `${query} مصر`;
  const params = new URLSearchParams({
    key: apiKey,
    cx: cseId,
    q: searchQuery,
    num: String(Math.min(10, Math.max(1, limit))),
    gl: 'eg',
    hl: 'ar',
    dateRestrict: 'm6',
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`https://www.googleapis.com/customsearch/v1?${params.toString()}`, {
      signal: controller.signal,
      next: { revalidate: 21600 },
    });
    if (!response.ok) {
      return { listings: [], error: `google_http_${response.status}`, enabled: true };
    }
    const json = (await response.json()) as {
      items?: Array<{
        title?: string;
        link?: string;
        snippet?: string;
        pagemap?: { cse_thumbnail?: Array<{ src?: string }>; cse_image?: Array<{ src?: string }> };
      }>;
    };

    const now = new Date().toISOString();
    const seen = new Set<string>();
    const listings: MarketListing[] = [];

    for (const item of json.items ?? []) {
      if (!item.link || !item.title) continue;
      let domain = '';
      try {
        domain = new URL(item.link).hostname.replace(/^www\./, '');
      } catch {
        continue;
      }
      if (/google\.|youtube\.|facebook\.com|instagram\.com|tiktok\.com|twitter\.com|x\.com|linkedin\.com/i.test(domain)) continue;
      if (seen.has(item.link)) continue;
      seen.add(item.link);

      const title = decodeHtml(item.title).replace(/\s*[|—–-]\s*[^|—–-]{0,70}$/, '').trim();
      const category = detectCategory(`${title} ${item.snippet ?? ''}`);
      if (category === 'Other') continue;
      const known = sourceForDomain(domain);
      const condition = detectCondition(`${title} ${item.snippet ?? ''}`, 'used');
      const brand = parseBrand(title);
      const model = parseModel(title, category);
      const priceEgp = priceFromSnippet(item.snippet ?? '');
      const snippet = item.snippet ? decodeHtml(item.snippet).slice(0, 240) : null;

      listings.push({
        id: stableId(DISCOVERY_SOURCE_ID, item.link),
        sourceId: known?.id ?? `web-${slugify(domain)}`,
        sourceName: known?.name ?? domain,
        sourceNameAr: known?.nameAr ?? domain,
        sourceType: known?.type ?? sourceTypeForDomain(domain),
        title,
        url: item.link,
        category,
        condition,
        priceEgp,
        city: normalizeCity(`${title} ${snippet ?? ''}`),
        imageUrl: item.pagemap?.cse_thumbnail?.[0]?.src ?? item.pagemap?.cse_image?.[0]?.src ?? null,
        brand,
        model,
        specs: parseSpecs(title, category),
        socket: null,
        ramType: null,
        wattage: null,
        formFactor: null,
        capacityGb: null,
        seller: known?.name ?? domain,
        availability: condition === 'used' ? 'in-stock' : 'unknown',
        firstSeen: now,
        lastSeen: now,
        lastChecked: now,
        previousPriceEgp: null,
        priceChangedAt: null,
        isNew: false,
        isLive: true,
      });
      if (listings.length >= limit) break;
    }

    return { listings, error: null, enabled: true };
  } catch (error) {
    return { listings: [], error: error instanceof Error ? error.message : 'google_failed', enabled: true };
  } finally {
    clearTimeout(timer);
  }
}
