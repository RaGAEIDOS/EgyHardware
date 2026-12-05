import { describe, expect, it } from 'vitest';
import type { NormalizedListing } from '../src/types';
import { evaluateAlerts } from '../src';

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
    governororate: null,
    thumbnailUrl: null,
    firstSeen: new Date(),
    lastSeen: new Date(),
    isActive: true,
    ...overrides,
  };
}

describe('alerts', () => {
  it('returns no triggers when there are no saved searches', () => {
    expect(evaluateAlerts([makeListing({})], [])).toHaveLength(0);
  });

  it('triggers when query and max price match', () => {
    const triggers = evaluateAlerts([makeListing({})], [
      { id: 'saved-1', userId: 'u1', query: 'rtx 3060', maxPrice: 8000, notifyVia: 'email', isActive: true },
    ]);
    expect(triggers).toHaveLength(1);
    expect(triggers[0].savedSearchId).toBe('saved-1');
  });

  it('does not trigger when price exceeds max', () => {
    const triggers = evaluateAlerts([makeListing({ priceEgp: 9000 })], [
      { id: 'saved-1', userId: 'u1', query: 'rtx 3060', maxPrice: 8000, notifyVia: 'email', isActive: true },
    ]);
    expect(triggers).toHaveLength(0);
  });

  it('does not trigger for inactive saved searches', () => {
    const triggers = evaluateAlerts([makeListing({})], [
      { id: 'saved-1', userId: 'u1', query: 'rtx 3060', maxPrice: 8000, notifyVia: 'email', isActive: false },
    ]);
    expect(triggers).toHaveLength(0);
  });
});
