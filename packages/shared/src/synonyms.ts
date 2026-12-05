import type { Category } from './types';

/**
 * Arabic <-> English synonym dictionary used for search expansion
 * and category detection.
 *
 * Arabic: "كارت شاشة" = GPU, "رام" = RAM, "هارد" = HDD, "معالج" = CPU,
 *         "باور" = PSU, "ماذربورد" = Motherboard, "مبرد" = Cooling, ...
 * English: gpu, cpu, ram, hdd, ssd, psu, motherboard, cooling, monitor, ...
 */
export const CATEGORY_SYNONYMS: Record<string, Category> = {
  // GPU
  'كارت شاشة': 'GPU',
  'كرت شاشة': 'GPU',
  'كارت': 'GPU',
  'كرت': 'GPU',
  'gpu': 'GPU',
  'rtx': 'GPU',
  'gtx': 'GPU',
  'nvidia': 'GPU',
  'geforce': 'GPU',
  // RAM
  'رام': 'RAM',
  'رام معالجة': 'RAM',
  'ram': 'RAM',
  // Storage
  'هارد': 'HDD',
  'هارد ديسك': 'HDD',
  'ssd': 'SSD',
  // CPU
  'معالج': 'CPU',
  'معالجات': 'CPU',
  'cpu': 'CPU',
  'ryzen': 'CPU',
  'phenom': 'CPU',
  'athlon': 'CPU',
  'intel': 'CPU',
  'core': 'CPU',
  // PSU
  'باور': 'PSU',
  'باتش': 'PSU',
  'power supply': 'PSU',
  // Motherboard
  'ماذربورد': 'Motherboard',
  'motherboard': 'Motherboard',
  // Cooling
  'مبرد': 'Cooling',
  'مروحة': 'Cooling',
  'cooling': 'Cooling',
  // Monitor
  'شاشة': 'Monitor',
  'monitor': 'Monitor',
  // Laptop
  'لاب توب': 'Laptop',
  'لابتوب': 'Laptop',
  'لاب': 'Laptop',
  'laptop': 'Laptop',
  // Prebuilt
  'prebuilt pc': 'Prebuilt PC',
  'prebuilt': 'Prebuilt PC',
  // Peripherals
  'peripherals': 'Peripherals',
  'peripheral': 'Peripherals',
  'لوحة مفاتيح': 'Peripherals',
  // Case
  'case': 'Case',
  'صندوق': 'Case',
};

/** Normalize a raw user query: trim, lowercase, collapse spaces. */
export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Expand a user query into searchable tokens (Arabic + English + synonyms). */
export function expandQuery(query: string): string[] {
  const normalized = normalizeQuery(query);
  const tokens = normalized
    .split(' ')
    .map((token) => token.trim())
    .filter((token) => token.length > 0);
  const expanded = new Set<string>();
  for (const token of tokens) {
    expanded.add(token);
    const synonym = CATEGORY_SYNONYMS[token];
    if (synonym) expanded.add(synonym);
  }
  return Array.from(expanded);
}
