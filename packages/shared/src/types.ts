export const CATEGORIES = [
  'CPU',
  'GPU',
  'RAM',
  'Motherboard',
  'SSD',
  'HDD',
  'PSU',
  'Case',
  'Cooling',
  'Monitor',
  'Laptop',
  'Prebuilt PC',
  'Peripherals',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type SourceType = 'store' | 'classified' | 'social';

export type SourceStatus = 'active' | 'limited' | 'disabled';

/** Normalized condition of a listing (open-box included). */
export type Condition = 'new' | 'used' | 'open-box';

/** Condition as declared by a source connector. */
export type ConnectorCondition = 'new' | 'used' | 'mixed';

export interface RawListing {
  sourceId: string;
  externalId?: string | null;
  url: string;
  title: string;
  /** Price in integer EGP when already known, otherwise null. */
  priceEgp?: number | null;
  condition?: Condition | null;
  category?: Category | null;
  city?: string | null;
  governororate?: string | null;
  thumbnailUrl?: string | null;
  firstSeen?: Date;
  lastSeen?: Date;
  fetchedAt?: Date;
}

export interface NormalizedListing {
  sourceId: string;
  externalId: string | null;
  url: string;
  title: string;
  normalizedTitle: string;
  category: Category | null;
  brand: string | null;
  model: string | null;
  capacityGb: number | null;
  speedMhz: number | null;
  generation: string | null;
  condition: Condition;
  priceEgp: number | null;
  currency: string | null;
  city: string | null;
  governororate: string | null;
  thumbnailUrl: string | null;
  firstSeen: Date;
  lastSeen: Date;
  isActive: boolean;
}
