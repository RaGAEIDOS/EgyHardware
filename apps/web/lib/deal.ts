import { usedPriceCeiling } from './market/price-reference';

interface PricedListing {
  id?: string;
  title?: string | null;
  model?: string | null;
  category?: string | null;
  condition: string;
  priceEgp: number | null;
  capacityGb?: number | null;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianValue = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return medianValue;
}

export type DealLabel = 'good-deal' | 'scam' | 'normal' | 'overpriced' | 'overpriced-extreme';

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

/* ------------------------------------------------------------------ */
/* Overpricing guard                                                   */
/* ------------------------------------------------------------------ */

export type OverpriceVerdict = 'overpriced' | 'overpriced-extreme';

export interface OverpriceAssessment {
  verdict: OverpriceVerdict | null;
  /** Listing price divided by the estimated fair ceiling. */
  ratio: number | null;
  /** Estimated fair maximum price (EGP) for this model + condition. */
  fairMaxEgp: number | null;
}

/** Ratios above these thresholds (and the matching absolute excess) mark a listing as overpriced. */
const OVERPRICED_RATIO = 1.35;
const EXTREME_RATIO = 2.2;
const MIN_OVERPRICE_EXCESS_EGP = 300;
const MIN_EXTREME_EXCESS_EGP = 500;

/** New stock carries a warranty, so up to 30% above the used-market registry value is normal. */
const NEW_STOCK_PREMIUM = 1.3;

/** Categories whose grouped model key is a chip series precise enough for price comparison. */
const PRICE_CHECKED_CATEGORIES = new Set(['GPU', 'CPU']);

/** Categories where a capacity/type number must appear in the model key (otherwise the key is too coarse). */
const CAPACITY_GUARDED_CATEGORIES = new Set(['RAM', 'SSD', 'HDD']);

/**
 * Titles that describe a complete device or bundle rather than the component itself.
 * A laptop's RTX 3060 is not a desktop RTX 3060, and a full gaming setup is not a GPU,
 * so their prices must never be compared against bare-component peers.
 */
const NON_COMPONENT_TITLE_PATTERN =
  /laptop|notebook|macbook|thinkpad|ideapad|elitebook|probook|latitude|victus|legion|pavilion|aspire|vivobook|zenbook|omnibook|inspiron|expertbook|travelmate|zbook|raider|katana|cyborg|crosshair|msi\s*prestige|zephyrus|\bloq\b|لابتوب|لاب\s*توب|workstation|ورك\s*ستيشن|\btower\b|gaming\s*setup|(?:سيت|set)\s*(?:[اأ]ب|up)|باندل|\bbundle\b|all[\s-]*in[\s-]*one|(?:كمبيوتر|كومبيوتر)\s*كامل|(?:كمبيوتر|كومبيوتر|جهاز).{0,60}(?:رام|ram).{0,60}(?:هارد|ssd|hdd)|(?:رام|ram)\s*\d+\s*(?:gb|giga)?[^|]{0,40}(?:هارد|ssd|hdd)|\+[^+]{0,60}(?:ddr[345]|\bram\b|رام)|مع\s*شاش[هة]/i;

function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[index];
}

/**
 * Flag listings priced far above the fair value of the same model.
 *
 * The fair ceiling is derived from the catalog itself, most trusted first (the lowest anchor wins):
 *  - 85% of the median new-price when at least 3 new offers exist (a used unit should not cost like new);
 *  - the 75th percentile of same-condition, same-VRAM peers when at least 3 exist;
 *  - the curated fair-value registry (`price-reference.ts`) for models where every seller
 *    inflates together and peers provide no honest anchor. The registry stores used-market
 *    values, so new stock gets a 30% warranty allowance.
 */
export function assessOverprice(listing: PricedListing, peers: PricedListing[]): OverpriceAssessment {
  const empty: OverpriceAssessment = { verdict: null, ratio: null, fairMaxEgp: null };
  const category = listing.category ?? null;
  if (listing.priceEgp === null || !listing.model || !category) return empty;
  if (!PRICE_CHECKED_CATEGORIES.has(category) && !CAPACITY_GUARDED_CATEGORIES.has(category)) return empty;
  if (CAPACITY_GUARDED_CATEGORIES.has(category) && !/\d+\s*(?:gb|gib|tb|tib)\b/i.test(listing.model)) return empty;
  if (listing.title && NON_COMPONENT_TITLE_PATTERN.test(listing.title)) return empty;

  const others = peers.filter(
    (peer) =>
      peer.priceEgp !== null &&
      (listing.id === undefined || peer.id !== listing.id) &&
      // A 16GB card and an 8GB card are different products with different prices.
      (category !== 'GPU' ||
        listing.capacityGb == null ||
        peer.capacityGb == null ||
        peer.capacityGb === listing.capacityGb),
  );
  const sameCondition = others.filter((peer) => peer.condition === listing.condition).map((peer) => peer.priceEgp as number);
  const newPrices = others.filter((peer) => peer.condition === 'new').map((peer) => peer.priceEgp as number);
  const usedLike = listing.condition === 'used' || listing.condition === 'open-box';

  const anchors: number[] = [];
  if (usedLike && newPrices.length >= 3) {
    const newMedian = median(newPrices);
    if (newMedian !== null && newMedian > 0) anchors.push(newMedian * 0.85);
  }
  if (sameCondition.length >= 3) {
    const p75 = percentile(sameCondition, 0.75);
    if (p75 !== null && p75 > 0) anchors.push(p75);
  }
  const ceiling = usedPriceCeiling(listing.model);
  if (ceiling) anchors.push(usedLike ? ceiling : ceiling * NEW_STOCK_PREMIUM);
  if (anchors.length === 0) return empty;

  const fairMaxEgp = Math.round(Math.min(...anchors));
  if (fairMaxEgp <= 0) return empty;

  const ratio = listing.priceEgp / fairMaxEgp;
  const excess = listing.priceEgp - fairMaxEgp;
  if (ratio >= EXTREME_RATIO && excess >= MIN_EXTREME_EXCESS_EGP) {
    return { verdict: 'overpriced-extreme', ratio, fairMaxEgp };
  }
  if (ratio >= OVERPRICED_RATIO && excess >= MIN_OVERPRICE_EXCESS_EGP) {
    return { verdict: 'overpriced', ratio, fairMaxEgp };
  }
  return { verdict: null, ratio, fairMaxEgp };
}
