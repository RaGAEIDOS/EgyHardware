import type { NormalizedListing } from './types';

export interface SavedSearch {
  id: string;
  userId: string;
  query: string;
  category?: string | null;
  maxPrice?: number | null;
  notifyVia: 'email' | 'telegram' | 'both';
  isActive: boolean;
}

export interface AlertTrigger {
  savedSearchId: string;
  listing: NormalizedListing;
}

/** Evaluate new listings against saved searches and return triggered alerts. */
export function evaluateAlerts(listings: NormalizedListing[], savedSearches: SavedSearch[]): AlertTrigger[] {
  const triggers: AlertTrigger[] = [];
  for (const listing of listings) {
    if (listing.priceEgp === null) continue;
    for (const saved of savedSearches) {
      if (!saved.isActive) continue;
      if (saved.maxPrice != null && listing.priceEgp > saved.maxPrice) continue;
      const haystack = `${listing.title} ${listing.brand ?? ''} ${listing.model ?? ''} ${listing.category ?? ''}`.toLowerCase();
      const tokens = saved.query.toLowerCase().split(/\s+/).filter((token) => token.length > 0);
      const matches = tokens.every((token) => haystack.includes(token));
      if (matches) {
        triggers.push({ savedSearchId: saved.id, listing });
      }
    }
  }
  return triggers;
}
