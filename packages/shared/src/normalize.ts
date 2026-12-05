import { CATEGORIES, type Category, type Condition, type NormalizedListing, type RawListing } from './types';
import { CATEGORY_SYNONYMS } from './synonyms';

const ARABIC_DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

/** Convert Arabic-Indic digits (٠-٩) to ASCII digits (0-9). */
export function normalizeArabicDigits(input: string): string {
  return input.replace(/[٠-٩]/g, (digit) => ARABIC_DIGITS[digit] ?? digit);
}

const CALL_FOR_PRICE_PATTERNS: RegExp[] = [
  /call\s+for\s+(?:price|quote)/i,
  /pricing\s+on\s+request/i,
  /price\s+on\s+request/i,
  /upon\s+request/i,
  /السعر\s+عند\s+الطلب/i,
  /التسعير\s+حسب\s+الطلب/i,
  /لا\s+يوجد\s+سعر/i,
];

/** Parse a messy price string into integer EGP. Arabic-Indic digits, "ألف"/"k", EGP/JP/EGP suffixes supported. */
export function parsePrice(input?: string | number | null): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') {
    return Number.isFinite(input) && input >= 0 ? Math.round(input) : null;
  }
  const text = normalizeArabicDigits(input).trim().toLowerCase().replace(/,/g, '').replace(/\s+/g, ' ').trim();
  if (!text) return null;
  if (CALL_FOR_PRICE_PATTERNS.some((pattern) => pattern.test(text))) return null;
  const numberMatch = text.match(/(\d+(?:\.\d+)?)/);
  if (!numberMatch) return null;
  const value = parseFloat(numberMatch[1]);
  const start = numberMatch.index ?? 0;
  const end = start + numberMatch[0].length;
  const rest = text.slice(end).trim();
  let multiplier = 1;
  const multiplierMatch = rest.match(/^(ألف|الألف|كيلو|kilo|k|thousand|ثمين|ثمينه)/);
  if (multiplierMatch) {
    multiplier = 1000;
  } else if (/^k/i.test(rest)) {
    multiplier = 1000;
  }
  const finalValue = value * multiplier;
  return finalValue > 0 ? Math.round(finalValue) : null;
}

const CONDITION_PATTERNS: Array<{ condition: Condition; pattern: RegExp }> = [
  { condition: 'open-box', pattern: /كسر\s*زيرو|open\s*box|opened|استيراد|recondition/i },
  { condition: 'used', pattern: /مستعمل|used|معروض|for\s*parts/i },
  { condition: 'new', pattern: /جديد|new|جديدة|السوق\s+الجديد/i },
];

/** Detect new / used / open-box condition from Arabic and English keywords. */
export function detectCondition(title?: string | null, fallback: Condition = 'new'): Condition {
  if (!title) return fallback;
  const text = normalizeArabicDigits(title);
  for (const { condition, pattern } of CONDITION_PATTERNS) {
    if (pattern.test(text)) return condition;
  }
  return fallback;
}

/** Normalize a raw category string (English or Arabic) to a canonical category. */
export function normalizeCategory(input?: string | null): Category | null {
  if (!input) return null;
  const text = normalizeArabicDigits(input).trim().toLowerCase();
  const compact = text.replace(/\s+/g, ' ');
  const direct = CATEGORIES.find((category) => category.toLowerCase() === compact);
  if (direct) return direct;
  const synonym =
    CATEGORY_SYNONYMS[compact] ?? CATEGORY_SYNONYMS[text] ?? CATEGORY_SYNONYMS[compact.replace(/\s+/g, '')];
  if (synonym) return synonym;
  if (/rtx|gtx|geforce|nvidia|quadro|كارت|كرت/.test(text)) return 'GPU';
  if (/ryzen|phenom|athlon|intel|core|pentium|celeron|atom|xeon|معالج|معالجه|cpu/.test(text)) return 'CPU';
  if (/ram|رام|ذاكرة|memory|نصف/.test(text)) return 'RAM';
  if (/ssd/.test(text)) return 'SSD';
  if (/hdd|هارد|hard|disk|ديسك/.test(text)) return 'HDD';
  if (/psu|power|باور|باتش|بات/.test(text)) return 'PSU';
  if (/motherboard|mobo|ماذربورد/.test(text)) return 'Motherboard';
  if (/cool|مبرد|مروحة|fan/.test(text)) return 'Cooling';
  if (/monitor|شاشة|screen|lcd|ips|display/.test(text)) return 'Monitor';
  if (/laptop|لاب|notebook|لابتوب/.test(text)) return 'Laptop';
  if (/prebuilt|custom|بوت|بات/i.test(text)) return 'Prebuilt PC';
  if (/peripheral|keyboard|mouse|لوحة مفاتيح|فأرة|ماوس/.test(text)) return 'Peripherals';
  if (/case|صندوق/.test(text)) return 'Case';
  return null;
}

const CITY_SYNONYMS: Record<string, string> = {
  cairo: 'Cairo',
  alexandria: 'Alexandria',
  giza: 'Giza',
  mansoura: 'Mansoura',
  tanta: 'Tanta',
  zagazig: 'Zagazig',
  ismailia: 'Ismailia',
  portsaid: 'Port Said',
  suez: 'Suez',
  hurghada: 'Hurghada',
  'marsa matruh': 'Marsa Matruh',
  luxor: 'Luxor',
  aswan: 'Aswan',
  faiyum: 'Faiyum',
  benisuef: 'Beni Suef',
  sohag: 'Sohag',
  qena: 'Qena',
  minya: 'Minya',
  kafr: 'Kafr El Sheikh',
  dakahlia: 'Dakahlia',
  behaira: 'Beheira',
  gharbia: 'Gharbia',
  // Arabic names
  'القاهرة': 'Cairo',
  'القاهرة الجديدة': 'Cairo',
  'الإسكندرية': 'Alexandria',
  'الاسكندرية': 'Alexandria',
  'الجيزة': 'Giza',
  'المنيا': 'Minya',
  'الغربية': 'Gharbia',
};

const CITY_GOVERNORATES: Record<string, string> = {
  Cairo: 'Cairo',
  Giza: 'Giza',
  Alexandria: 'Alexandria',
  Hurghada: 'Red Sea',
  Luxor: 'Luxor',
  Aswan: 'Aswan',
  Faiyum: 'Faiyum',
  BeniSuef: 'Beni Suef',
};

/** Normalize a city / governorate string (Arabic or English) to a canonical English city name. */
export function normalizeCity(input?: string | null): string | null {
  if (!input) return null;
  const key = normalizeArabicDigits(input).trim().toLowerCase().replace(/\s+/g, ' ');
  const normalizedKey = key.replace(/\s+/g, '');
  const city = CITY_SYNONYMS[key] ?? CITY_SYNONYMS[normalizedKey] ?? null;
  return city;
}

export interface ParsedSpecs {
  brand: string | null;
  model: string | null;
  capacityGb: number | null;
  speedMhz: number | null;
  generation: string | null;
}

const BRAND_KEYWORDS: Array<{ pattern: RegExp; brand: string }> = [
  { pattern: /\b(rtx|gtx|nvidia|geforce|quadro|tesla|vision|quadro)/i, brand: 'NVIDIA' },
  { pattern: /\b(amd|radeon|ryzen|athlon|phenom)/i, brand: 'AMD' },
  { pattern: /\b(intel|core|pentium|celeron|atom|xeon)/i, brand: 'Intel' },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Extract brand / model / capacity / speed / generation from a messy product title. */
export function parseModel(title: string): ParsedSpecs {
  const base = normalizeArabicDigits(title).trim();
  let brand: string | null = null;
  for (const { pattern, brand: canonical } of BRAND_KEYWORDS) {
    const match = base.match(pattern);
    if (match) {
      brand = canonical;
      break;
    }
  }

  let text = base;
  if (brand) {
    text = text.replace(new RegExp(`\\b${escapeRegExp(brand)}\\b`, 'i'), ' ');
  }

  const capacityMatch = text.match(/(\d+(?:\.\d+)?)\s*(gb|gib|mb|mib|tb|tib)/i);
  const capacityRaw = capacityMatch ? parseFloat(capacityMatch[1]) : null;
  const capacityUnit = capacityMatch ? capacityMatch[2].toLowerCase() : '';
  const capacityGb =
    capacityRaw === null
      ? null
      : capacityUnit.startsWith('t')
        ? Math.round(capacityRaw * 1024)
        : capacityUnit.startsWith('m')
          ? Math.round(capacityRaw / 1024)
          : Math.round(capacityRaw);

  const isMemory = /ddr|ram|memory|رام|ذاكرة|نصف/i.test(base);
  const speedMatch = text.match(/(\d{3,4})\s*mhz/i) ?? (isMemory ? text.match(/(?:^|\s)(\d{3,4})(?:\s|$)/i) : null);
  const speedMhz = speedMatch ? parseInt(speedMatch[1], 10) : null;

  const generationMatch = base.match(/(?:gen|generation|جيل)\s*[-:]?\s*(\d{3,4})/i);
  const generation = generationMatch ? generationMatch[1] : null;

  let modelText = text;
  modelText = modelText.replace(/(\d+(?:\.\d+)?\s*(?:gb|gib|mb|mib|tb|tib))/gi, ' ');
  modelText = modelText.replace(/(\d{3,4}\s*mhz)/gi, ' ');
  modelText = modelText.replace(/(?:gen|generation|جيل)\s*[-:]?\s*\d{3,4}/gi, ' ');
  modelText = modelText.replace(/\s+/g, ' ').trim();

  const model = modelText.length > 0 ? modelText : brand;

  return { brand, model, capacityGb, speedMhz, generation };
}

/** Normalize a raw listing into a fully structured NormalizedListing. */
export function normalizeListing(raw: RawListing): NormalizedListing {
  const condition = raw.condition ?? detectCondition(raw.title);
  const specs = parseModel(raw.title);
  const priceEgp = raw.priceEgp ?? null;
  const city = normalizeCity(raw.city);
  const governororate = city ? CITY_GOVERNORATES[city] ?? null : null;

  return {
    sourceId: raw.sourceId,
    externalId: raw.externalId ?? null,
    url: raw.url,
    title: raw.title,
    normalizedTitle: normalizeArabicDigits(raw.title).trim().toLowerCase(),
    category: raw.category ?? normalizeCategory(raw.title),
    brand: specs.brand,
    model: specs.model,
    capacityGb: specs.capacityGb,
    speedMhz: specs.speedMhz,
    generation: specs.generation,
    condition,
    priceEgp,
    currency: priceEgp !== null ? 'EGP' : null,
    city,
    governororate,
    thumbnailUrl: raw.thumbnailUrl ?? null,
    firstSeen: raw.firstSeen ?? new Date(),
    lastSeen: raw.lastSeen ?? new Date(),
    isActive: true,
  };
}
