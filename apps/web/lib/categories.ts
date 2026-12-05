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

export type CategoryKey = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<string, { ar: string; en: string }> = {
  CPU: { ar: 'معالج', en: 'CPU' },
  GPU: { ar: 'كرت شاشة', en: 'GPU' },
  RAM: { ar: 'رام', en: 'RAM' },
  Motherboard: { ar: 'ماذربورد', en: 'Motherboard' },
  SSD: { ar: 'SSD', en: 'SSD' },
  HDD: { ar: 'هارد', en: 'HDD' },
  PSU: { ar: 'باور', en: 'PSU' },
  Case: { ar: 'صندوق', en: 'Case' },
  Cooling: { ar: 'مبرد', en: 'Cooling' },
  Monitor: { ar: 'شاشة', en: 'Monitor' },
  Laptop: { ar: 'لاب توب', en: 'Laptop' },
  'Prebuilt PC': { ar: 'جهاز جديد مخصص', en: 'Prebuilt PC' },
  Peripherals: { ar: 'مستلزمات', en: 'Peripherals' },
};
