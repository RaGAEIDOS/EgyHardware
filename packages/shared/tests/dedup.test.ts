import { describe, expect, it } from 'vitest';
import type { NormalizedListing } from '../src/types';
import { dedupeListings, findDuplicateGroups, listingDedupKey } from '../src';

function makeListing(overrides: Partial<NormalizedListing>): NormalizedListing {
  return {
    sourceId: 'btech',
    externalId: '1',
    url: 'https://example.com/1',
    title: 'RTX 3060 12GB',
    normalizedTitle: 'rtx 3060 12gb',
    category: 'GPU',
    brand: 'NVIDIA',
    model: 'RTX 3060',
    capacityGb: 12,
    speedMhz: null,
    generation: null,
    condition: 'new',
    priceEgp: 7500,
    currency: 'EGP',
    city: 'Cairo',
    governororate: 'Giza',
    thumbnailUrl: null,
    firstSeen: new Date(),
    lastSeen: new Date(),
    isActive: true,
    ...overrides,
  };
}

describe('dedup', () => {
  it('builds a stable dedup key', () => {
    const a = makeListing({ sourceId: 'btech', priceEgp: 7500, model: 'RTX 3060' });
    const b = makeListing({ sourceId: 'btech', priceEgp: 7500, model: 'RTX 3060' });
    expect(listingDedupKey(a)).toBe(listingDedupKey(b));
    const c = makeListing({ sourceId: 'btech', priceEgp: 7400, model: 'RTX 3060' });
    expect(listingDedupKey(a)).not.toBe(listingDedupKey(c));
  });

  it('finds duplicate groups', () => {
    const a = makeListing({ sourceId: 'btech', priceEgp: 7500 });
    const b = makeListing({ sourceId: 'btech', priceEgp: 7500, externalId: '2' });
    const groups = findDuplicateGroups([a, b]);
    expect(groups).toHaveLength(1);
    expect(groups[0].listings).toHaveLength(2);
  });

  it('dedupes listings with same source/city/model/price', () => {
    const a = makeListing({ sourceId: 'btech', priceEgp: 7500, model: 'RTX 3060' });
    const b = makeListing({ sourceId: 'btech', priceEgp: 7500, model: 'RTX 3060', externalId: '2', url: 'https://example.com/2' });
    const unique = dedupeListings([a, b]);
    expect(unique).toHaveLength(1);
  });
});
