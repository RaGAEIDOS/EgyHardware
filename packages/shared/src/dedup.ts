import type { NormalizedListing } from './types';

export interface DuplicateGroup {
  key: string;
  listings: NormalizedListing[];
}

/** Build a fuzzy dedup key: source + city + normalized model + price. */
export function listingDedupKey(listing: NormalizedListing): string {
  const model = (listing.model ?? listing.title).trim().toLowerCase();
  const price = listing.priceEgp ?? -1;
  const city = listing.city ?? 'unknown';
  return `${listing.sourceId}|${city}|${model}|${price}`;
}

/** Group listings into duplicate groups. */
export function findDuplicateGroups(listings: NormalizedListing[]): DuplicateGroup[] {
  const groups = new Map<string, NormalizedListing[]>();
  for (const listing of listings) {
    const key = listingDedupKey(listing);
    const group = groups.get(key);
    if (group) {
      group.push(listing);
    } else {
      groups.set(key, [listing]);
    }
  }
  return Array.from(groups.entries())
    .map(([key, groupListings]) => ({ key, listings: groupListings }))
    .filter((group) => group.listings.length > 1);
}

/** Return listings deduplicated by source + city + normalized model + price. */
export function dedupeListings(listings: NormalizedListing[]): NormalizedListing[] {
  const seen = new Set<string>();
  const unique: NormalizedListing[] = [];
  for (const listing of listings) {
    const key = listingDedupKey(listing);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(listing);
  }
  return unique;
}
