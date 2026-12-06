import type { CategoryKey } from '@/lib/categories';
import type { MarketCondition } from '@/lib/market/types';

export const BUILDER_SLOTS = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'ssd',
  'hdd',
  'psu',
  'case',
  'cooling',
  'monitor',
] as const;

export type BuilderSlot = (typeof BUILDER_SLOTS)[number];

export const SLOT_META: Record<
  BuilderSlot,
  { category: CategoryKey; required: boolean; group: 'core' | 'storage' | 'extras' }
> = {
  cpu: { category: 'CPU', required: true, group: 'core' },
  motherboard: { category: 'Motherboard', required: true, group: 'core' },
  ram: { category: 'RAM', required: true, group: 'core' },
  gpu: { category: 'GPU', required: false, group: 'core' },
  ssd: { category: 'SSD', required: false, group: 'storage' },
  hdd: { category: 'HDD', required: false, group: 'storage' },
  psu: { category: 'PSU', required: true, group: 'core' },
  case: { category: 'Case', required: true, group: 'core' },
  cooling: { category: 'Cooling', required: false, group: 'core' },
  monitor: { category: 'Monitor', required: false, group: 'extras' },
};

/** A single pickable part, deduped to the cheapest in-stock offer for its model. */
export interface BuildPart {
  id: string;
  slot: BuilderSlot;
  name: string;
  title: string;
  category: CategoryKey;
  brand: string | null;
  model: string | null;
  priceEgp: number;
  condition: MarketCondition;
  sourceName: string;
  sourceNameAr: string;
  city: string | null;
  imageUrl: string | null;
  url: string;
  lastSeen: string;
  specs: string | null;
  socket: string | null;
  ramType: string | null;
  wattage: number | null;
  formFactor: string | null;
  capacityGb: number | null;
  supportedSockets: string[];
  supportedFormFactors: string[];
  powerDraw: number | null;
}

export type BuilderOptions = Record<BuilderSlot, BuildPart[]>;
export type BuildSelection = Partial<Record<BuilderSlot, BuildPart>>;

export type CheckStatus = 'ok' | 'warning' | 'error' | 'unknown';

export interface CompatibilityCheck {
  id: 'socket' | 'ram' | 'psu' | 'case' | 'cooler' | 'gpu';
  status: CheckStatus;
  messageKey: string | null;
}

export interface BuildAssessment {
  totalEgp: number;
  estimatedPower: number;
  recommendedPsu: number;
  checks: CompatibilityCheck[];
  missing: BuilderSlot[];
  score: 'compatible' | 'warning' | 'incompatible' | 'empty';
}

export interface SavedBuild {
  id: string;
  name: string;
  totalEgp: number;
  budget: number | null;
  ids: string[];
  createdAt: string;
}
