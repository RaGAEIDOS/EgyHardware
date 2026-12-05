interface PricedListing {
  model?: string | null;
  condition: string;
  priceEgp: number | null;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianValue = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return medianValue;
}

export type DealLabel = 'good-deal' | 'scam' | 'normal';

export function assessDeal(listing: PricedListing, peers: PricedListing[]): DealLabel | null {
  const ratio = dealRatio(listing, peers);
  if (ratio === null) return null;
  if (ratio <= 0.6) return 'scam';
  if (ratio <= 0.85) return 'good-deal';
  return 'normal';
}

export function dealRatio(listing: PricedListing, peers: PricedListing[]): number | null {
  if (!listing.model || listing.priceEgp === null) return null;
  const prices = peers
    .filter((peer) => peer.model === listing.model && peer.condition === listing.condition && peer.priceEgp !== null)
    .map((peer) => peer.priceEgp as number)
    .sort((a, b) => a - b);
  const med = median(prices);
  if (med === null || med === 0) return null;
  return listing.priceEgp / med;
}
