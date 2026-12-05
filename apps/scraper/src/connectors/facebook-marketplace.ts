import type { SourceConnector } from '@egy/shared';

/**
 * Facebook Marketplace connector — Phase 1/3 deep-link only.
 * No official API, no automated logins, no headless browsing.
 * Live listing ingestion via the owner's browser extension is Phase 3+ (disabled by default).
 */
export const facebookMarketplaceConnector: SourceConnector = {
  id: 'facebook-marketplace',
  name: 'Facebook Marketplace',
  type: 'social',
  condition: 'mixed',
  rateLimitMs: 0,
  status: 'active',
  search: async (): Promise<never[]> => [],
  buildDeepLink: (query: string, city?: string): string =>
    `https://www.facebook.com/marketplace/search/?query=${encodeURIComponent(query)}&location=${encodeURIComponent(city ?? 'Cairo')}`,
};
