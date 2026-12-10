import type { CategoryKey } from '@/lib/categories';
import type { MarketCondition, MarketListing } from './types';

const ARABIC_DIGITS: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

export function toLatinDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_DIGITS[digit] ?? digit);
}

/** Remove Arabic diacritics/tatweel and unify alef/ya/ta-marbuta variants. */
export function normalizeArabic(input: string): string {
  return toLatinDigits(input)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** Search normalization: adds spaces between letters and digits so "16GB" matches "16 gb". */
export function normalizeForSearch(input: string): string {
  return normalizeArabic(input)
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/([a-z])\s*-\s*([a-z0-9])/g, '$1 $2')
    .replace(/[^\p{L}\p{N}\s.#+]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Parse Egyptian price strings: "23.499,00 EGP", "٤٬٥٠٠ جنيه", "12k", "ألف". */
export function parsePrice(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') return Number.isFinite(input) && input > 0 ? Math.round(input) : null;
  const raw = String(input).trim();
  if (!raw) return null;
  if (/اتصل|عند الطلب|سعر عند|call for|price on request/i.test(raw)) return null;

  const text = normalizeArabic(raw);
  let normalized = text.replace(/[^\d.,]/g, '');
  if (!normalized) return null;

  if (normalized.includes('.') && normalized.includes(',')) {
    const lastDot = normalized.lastIndexOf('.');
    const lastComma = normalized.lastIndexOf(',');
    if (lastComma > lastDot) normalized = normalized.replace(/\./g, '').replace(',', '.');
    else normalized = normalized.replace(/,/g, '');
  } else if (normalized.includes(',')) {
    if (/,\d{2}$/.test(normalized)) normalized = normalized.replace(',', '.');
    else normalized = normalized.replace(/,/g, '');
  } else if (/\.\d{3}(?:\D|$)/.test(normalized)) {
    normalized = normalized.replace(/\./g, '');
  }

  let value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;

  const numberMatch = normalized.match(/(\d+(?:\.\d+)?)/);
  const after = numberMatch ? text.slice(Math.max(0, text.indexOf(numberMatch[1]) + numberMatch[1].length)).trim() : '';
  if (/^(k|ألف|الف|كيلو|thousand)/i.test(after)) value *= 1000;
  return Math.round(value);
}

const OPEN_BOX_PATTERN = /كسر\s*زيرو|open\s*box|opened\s*box|box\s*opened|refurb|recondition/i;
const USED_PATTERN = /مستعمل|مستعمله|استعمال|استيراد|used|like\s*new|pre[-\s]?owned|second[-\s]?hand|original\s*used|grade\s*[ab]\b/i;
const NEW_PATTERN = /جديد|جديده|new\b|sealed|brand\s*new|بالكرتونه/i;

export function detectCondition(title: string | null | undefined, fallback: MarketCondition = 'new'): MarketCondition {
  if (!title) return fallback;
  const text = normalizeArabic(title);
  if (OPEN_BOX_PATTERN.test(text)) return 'open-box';
  if (USED_PATTERN.test(text)) return 'used';
  if (NEW_PATTERN.test(text)) return 'new';
  return fallback;
}

const CATEGORY_RULES: Array<{ category: CategoryKey; pattern: RegExp }> = [
  { category: 'Peripherals', pattern: /keyboard|mouse|headset|headphone|gamepad|controller|webcam|microphone|power\s*strip|extension|\bups\b|adapter|charger|cable|كابل|كيبورد|ماوس|فاره|سماعه|هيدست|دراع|laptop\s*(?:stand|bag)|حامل\s*لابتوب|شنطة\s*لابتوب/i },
  { category: 'Prebuilt PC', pattern: /prebuilt|pre[-\s]?built|تجميعه|تجميعة|كمبيوتر\s*كامل|gaming\s*pc|desktop\s*pc|tower\s*pc|mini\s*pc|all\s*in\s*one|ready\s*pc|pc\s*bundle|workstation(?!\s*laptop)|كمبيوتر\s*جيمنج|جهاز\s*كمبيوتر|\bباندل\b|\bbundle\b|(?:hp|dell|lenovo)\s*aio|aio\s*(?:pc|computer|desktop)/i },
  { category: 'Laptop', pattern: /\blaptop\b|\bnotebook\b|macbook|thinkpad|ideapad|elitebook|probook|latitude|victus|legion|pavilion|aspire|vivobook|zenbook|surface\s*laptop|omnibook|inspiron|expertbook|travelmate|precision\s*\d|zbook|raider|ge66|ge76|katana|لابتوب|لاب\s*توب|\b(?:t420|t430|t440|t450|t460|t470|t480|t490|t580|x1\s*carbon|6470b|6570b|650\s*g1|7490|5480|e5470|840\s*g\d|850\s*g\d|[3-9]\d{2}\s?g\d)\b|core\s*i[3579].*(?:رام|ram).*(?:hdd|ssd|هارد)/i },
  { category: 'GPU', pattern: /\bgpu\b|graphics?\s*card|\bvga\b|geforce|\brtx\b|\bgtx\b|\brx\s?\d{3,4}\b|quadro|radeon|كارت\s*شاشه|كرت\s*شاشه|كروت\s*شاشه|كارت\s*جرافيك|كرت\s*جرافيك/i },
  { category: 'CPU', pattern: /\bcpu\b|processor|ryzen|threadripper|\bepyc\b|core\s*i[3579]|core\s*ultra|pentium|celeron|xeon|athlon|معالج|بروسيسور/i },
  { category: 'Motherboard', pattern: /motherboard|mainboard|\bmobo\b|\b(?:a320|a520|a620|b450|b550|b650e?|b760|b660|b560|b460|h410|h510|h610|h770|z690|z790|x470|x570|x670e?|x870e?|trx40|wrx80)[a-z]?\b|ماذربورد|لوحه\s*ام/i },
  { category: 'RAM', pattern: /\bram\b|memory|ddr[345]|رام|ذاكره\s*عشوائيه|ذاكرة\s*عشوائية/i },
  { category: 'SSD', pattern: /\bssd\b|nvme|m\.2|solid\s*state|هارد\s*ssd/i },
  { category: 'HDD', pattern: /\bhdd\b|hard\s*drive|hard\s*disk|هارد\s*ديسك|ديسك\s*صلب/i },
  { category: 'PSU', pattern: /\bpsu\b|power\s*supply|80\s*plus|80\+|باور\s*سبلاي|مزود\s*طاقه|واط|\b\d{3,4}\s*w\b/i },
  { category: 'Cooling', pattern: /case\s*fans?|(?:\d{2,3}\s*mm).{0,24}\bfans?\b|\bfans?\b.{0,24}\d{2,3}\s*mm/i },
  { category: 'Case', pattern: /\bcase\b|chassis|mid\s*tower|full\s*tower|صندوق|كيسه/i },
  { category: 'Cooling', pattern: /cooler|cooling|\baio\b|liquid\s*cool|air\s*cool|heatsink|fan\s*kit|\bblade\b|مبرد|مروحه|تبريد/i },
  { category: 'Monitor', pattern: /monitor|\bdisplay\b|\bscreen\b|شاشه|مونيتور|بوصه/i },
];

export function detectCategory(title: string | null | undefined, fallback: CategoryKey | 'Other' = 'Other'): CategoryKey | 'Other' {
  if (!title) return fallback;
  const text = normalizeArabic(title);
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(text)) return rule.category;
  }
  return fallback;
}

const CITIES: Record<string, string> = {
  القاهره: 'Cairo', القاهرة: 'Cairo', cairo: 'Cairo',
  الجيزه: 'Giza', الجيزة: 'Giza', giza: 'Giza',
  الاسكندريه: 'Alexandria', الإسكندرية: 'Alexandria', alexandria: 'Alexandria',
  الدقهليه: 'Dakahlia', الدقهلية: 'Dakahlia', dakahlia: 'Dakahlia',
  المنصوره: 'Dakahlia', المنصورة: 'Dakahlia', mansoura: 'Dakahlia',
  'البحر الاحمر': 'Red Sea', البحرالاحمر: 'Red Sea', 'red sea': 'Red Sea', redsea: 'Red Sea',
  الغردقه: 'Red Sea', الغردقة: 'Red Sea', hurghada: 'Red Sea',
  البحيره: 'Beheira', البحيرة: 'Beheira', beheira: 'Beheira',
  الفيوم: 'Fayoum', fayoum: 'Fayoum',
  الغربيه: 'Gharbia', الغربية: 'Gharbia', gharbia: 'Gharbia',
  طنطا: 'Gharbia', tanta: 'Gharbia',
  الاسماعيليه: 'Ismailia', الإسماعيلية: 'Ismailia', ismailia: 'Ismailia',
  المنوفيه: 'Monufia', المنوفية: 'Monufia', monufia: 'Monufia',
  المنيا: 'Minya', minya: 'Minya',
  القليوبيه: 'Qalyubia', القليوبية: 'Qalyubia', qalyubia: 'Qalyubia',
  'الوادي الجديد': 'New Valley', الواديالجديد: 'New Valley', 'new valley': 'New Valley', newvalley: 'New Valley',
  السويس: 'Suez', suez: 'Suez',
  اسوان: 'Aswan', أسوان: 'Aswan', aswan: 'Aswan',
  اسيوط: 'Asyut', أسيوط: 'Asyut', asyut: 'Asyut',
  'بني سويف': 'Beni Suef', بنيسويف: 'Beni Suef', 'beni suef': 'Beni Suef', benisuef: 'Beni Suef',
  بورسعيد: 'Port Said', 'بور سعيد': 'Port Said', 'port said': 'Port Said', portsaid: 'Port Said',
  دمياط: 'Damietta', damietta: 'Damietta',
  الشرقيه: 'Sharqia', الشرقية: 'Sharqia', sharqia: 'Sharqia',
  الزقازيق: 'Sharqia', zagazig: 'Sharqia',
  'جنوب سيناء': 'South Sinai', جنوبسيناء: 'South Sinai', 'south sinai': 'South Sinai', southsinai: 'South Sinai',
  'كفر الشيخ': 'Kafr El Sheikh', كفرالشيخ: 'Kafr El Sheikh', 'kafr el sheikh': 'Kafr El Sheikh', kafrelsheikh: 'Kafr El Sheikh',
  مطروح: 'Matrouh', matrouh: 'Matrouh',
  الاقصر: 'Luxor', الأقصر: 'Luxor', luxor: 'Luxor',
  قنا: 'Qena', qena: 'Qena',
  'شمال سيناء': 'North Sinai', شمالسيناء: 'North Sinai', 'north sinai': 'North Sinai', northsinai: 'North Sinai',
  سوهاج: 'Sohag', sohag: 'Sohag',
  '6 اكتوبر': '6th of October', '6th of october': '6th of October', '6thofoctober': '6th of October',
  'شرم الشيخ': 'Sharm El Sheikh', 'sharm el sheikh': 'Sharm El Sheikh', sharmelsheikh: 'Sharm El Sheikh',
};

export function normalizeCity(input: string | null | undefined): string | null {
  if (!input) return null;
  const key = normalizeArabic(input).replace(/\s+/g, ' ').trim();
  return CITIES[key] ?? CITIES[key.replace(/\s+/g, '')] ?? null;
}

export function parseSocket(text: string): string | null {
  const match = normalizeArabic(text).match(/\b(am5|am4|am3\+?|lga\s?-?\s?(?:1700|1851|1200|1151|1150|2066|2011)|strx4|str4|tr4)\b/i);
  if (!match) return null;
  return match[1].toUpperCase().replace(/\s+/g, '');
}

export function parseRamType(text: string): string | null {
  const match = normalizeArabic(text).match(/\bddr\s?([345])\b/i);
  return match ? `DDR${match[1]}` : null;
}

export function parseWattage(text: string): number | null {
  const match = normalizeArabic(text).match(/(\d{3,4})\s?(?:w\b|watt|واط)/i);
  return match ? Number.parseInt(match[1], 10) : null;
}

export function parseFormFactor(text: string): string | null {
  const normalized = normalizeArabic(text);
  if (/mini[\s-]?itx|itx/i.test(normalized)) return 'ITX';
  if (/micro[\s-]?atx|matx|m-atx/i.test(normalized)) return 'mATX';
  if (/\batx\b/i.test(normalized)) return 'ATX';
  return null;
}

export function parseCapacityGb(text: string): number | null {
  const match = normalizeArabic(text).match(/(\d+(?:\.\d+)?)\s*(gb|gib|tb|tib)\b/i);
  if (!match) return null;
  const value = Number.parseFloat(match[1]);
  const unit = match[2].toLowerCase();
  return unit.startsWith('t') ? Math.round(value * 1024) : Math.round(value);
}

export function parseCpuModel(title: string): string | null {
  const text = normalizeArabic(title);
  const ryzen = text.match(/\bryzen\s?([3579])\s?(\d{4}[a-z0-9]*)/i);
  if (ryzen) return `Ryzen ${ryzen[1]} ${ryzen[2].toUpperCase()}`;
  const intel = text.match(/\bi([3579])[-\s]?(\d{4,5}[a-z]*)/i);
  if (intel) return `i${intel[1]}-${intel[2].toUpperCase()}`;
  const ultra = text.match(/\b(ultra\s?[579]\s?\d{3}[a-z]*)/i);
  if (ultra) return ultra[1].toUpperCase();
  return null;
}

export function parseGpuModel(title: string): string | null {
  const text = normalizeArabic(title);
  const nvidia = text.match(/\b(rtx|gtx)\s?(\d{3,4})\s?(ti|super)?/i);
  if (nvidia) return `${nvidia[1].toUpperCase()} ${nvidia[2]}${nvidia[3] ? ` ${nvidia[3].toUpperCase()}` : ''}`;
  const amd = text.match(/\b(rx)\s?(\d{3,4})\s?(xt|gre)?/i);
  if (amd) return `${amd[1].toUpperCase()} ${amd[2]}${amd[3] ? ` ${amd[3].toUpperCase()}` : ''}`;
  return null;
}

const BRANDS = [
  'ASUS', 'MSI', 'Gigabyte', 'ZOTAC', 'Sapphire', 'XFX', 'PowerColor', 'EVGA', 'Palit', 'Gainward', 'INNO3D',
  'Corsair', 'Kingston', 'G.Skill', 'TeamGroup', 'Crucial', 'ADATA', 'Lexar', 'Samsung', 'Western Digital',
  'Seagate', 'Toshiba', 'Intel', 'AMD', 'NVIDIA', 'Dell', 'HP', 'Lenovo', 'Acer', 'Apple', 'Microsoft',
  'Logitech', 'Razer', 'SteelSeries', 'Fantech', 'Redragon', 'Cooler Master', 'NZXT', 'Lian Li', 'Phanteks',
  'Thermaltake', 'DeepCool', 'be quiet!', 'Seasonic', 'Super Flower', 'Antec', 'Aerocool',
];

export function parseBrand(title: string): string | null {
  const text = title.toLowerCase();
  for (const brand of BRANDS) {
    if (text.includes(brand.toLowerCase())) return brand;
  }
  if (/\brtx\b|\bgtx\b|geforce/i.test(title)) return 'NVIDIA';
  if (/\bryzen\b|\bradeon\b/i.test(title)) return 'AMD';
  return null;
}

export function parseModel(title: string, category?: CategoryKey | 'Other'): string | null {
  if (category === 'GPU') return parseGpuModel(title);
  if (category === 'CPU') return parseCpuModel(title);
  if (category === 'RAM') {
    const type = parseRamType(title);
    const capacity = parseCapacityGb(title);
    if (type && capacity) return `${type} ${capacity}GB`;
    return type ?? (capacity ? `${capacity}GB` : null);
  }
  if (category === 'PSU') {
    const wattage = parseWattage(title);
    return wattage ? `${wattage}W` : null;
  }
  if (category === 'Monitor') {
    const inch = normalizeArabic(title).match(/(\d{2}(?:\.\d)?)\s?(?:inch|بوصه|بوصة)/i);
    if (inch) return `${inch[1]}"`;
  }
  const gpu = parseGpuModel(title);
  if (gpu) return gpu;
  return parseCpuModel(title);
}

export function parseSpecs(title: string, category: CategoryKey | 'Other'): string | null {
  const parts: string[] = [];
  const socket = parseSocket(title);
  const ram = parseRamType(title);
  const watt = parseWattage(title);
  const capacity = parseCapacityGb(title);
  const form = parseFormFactor(title);
  if (socket) parts.push(socket);
  if (ram) parts.push(ram);
  if (capacity && ['SSD', 'HDD', 'RAM'].includes(category)) parts.push(capacity >= 1024 ? `${capacity / 1024}TB` : `${capacity}GB`);
  if (watt && category === 'PSU') parts.push(`${watt}W`);
  if (form) parts.push(form);
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function cleanTitle(title: string): string {
  return title
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s*[—|]\s*(facebook marketplace|dubizzle|opensooq|yojad|amazon\.eg|b\.tech)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugify(input: string): string {
  return normalizeForSearch(input)
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'item';
}

export function stableId(...parts: string[]): string {
  const value = parts.join('|');
  let hash = 5381;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 33) ^ value.charCodeAt(i);
  }
  return `l${(hash >>> 0).toString(36)}`;
}

const GROUPABLE_CATEGORIES: Array<CategoryKey> = ['CPU', 'GPU', 'RAM', 'Motherboard', 'SSD', 'HDD', 'PSU', 'Monitor', 'Laptop'];

export function productKey(listing: Pick<MarketListing, 'brand' | 'model' | 'category' | 'title'>): string | null {
  if (!listing.model) return null;
  if (!GROUPABLE_CATEGORIES.includes(listing.category as CategoryKey)) return null;
  const brand = listing.brand && !listing.model.toLowerCase().includes(listing.brand.toLowerCase()) ? `${listing.brand} ` : '';
  const key = slugify(`${brand}${listing.model}`);
  return key || null;
}

export function productDisplayName(listing: Pick<MarketListing, 'brand' | 'model' | 'category' | 'title'>): string {
  if (!listing.model) return listing.title;
  if (['CPU', 'GPU', 'Laptop'].includes(listing.category) && listing.brand && !listing.model.toLowerCase().includes(listing.brand.toLowerCase())) {
    return `${listing.brand} ${listing.model}`;
  }
  return listing.model;
}

/* ------------------------------------------------------------------ */
/* Arabic/English search                                               */
/* ------------------------------------------------------------------ */

const SYNONYM_GROUPS: string[][] = [
  ['ram', 'memory', 'رام', 'ذاكره', 'ذاكرة', 'الرام'],
  ['gpu', 'graphics', 'vga', 'video card', 'كارت شاشه', 'كرت شاشه', 'كارت', 'كرت', 'جرافيك'],
  ['cpu', 'processor', 'معالج', 'بروسيسور', 'المعالج'],
  ['motherboard', 'mainboard', 'mobo', 'ماذربورد', 'لوحه ام', 'لوحة ام'],
  ['psu', 'power supply', 'باور', 'مزود طاقه', 'مزود طاقة'],
  ['cooling', 'cooler', 'aio', 'مبرد', 'تبريد', 'مروحه', 'مروحة'],
  ['monitor', 'display', 'screen', 'شاشه', 'شاشة', 'مونيتور'],
  ['laptop', 'notebook', 'لاب توب', 'لابتوب', 'لاب', 'توب'],
  ['storage', 'ssd', 'hdd', 'nvme', 'هارد', 'تخزين'],
  ['case', 'chassis', 'صندوق', 'كيسه', 'كيسة'],
  ['gb', 'gigabyte', 'جيجا', 'جيجابايت'],
  ['tb', 'terabyte', 'تيرا', 'تيرابايت'],
  ['w', 'watt', 'واط'],
  ['hz', 'هيرتز'],
];

const STOPWORDS = new Set([
  'في', 'من', 'على', 'الى', 'إلى', 'عن', 'مع', 'او', 'أو', 'و', 'the', 'a', 'an', 'for', 'with', 'and',
  'مصر', 'egypt', 'eg', 'egp', 'جنيه', 'ج.م', 'سعر', 'اسعار', 'أسعار', 'price', 'بيع', 'للبيع', 'شراء',
  'used', 'new', 'مستعمل', 'مستعمله', 'مستعملة', 'جديد', 'جديده', 'جديدة', 'open box', 'كسر زيرو', 'توب',
]);

function synonymsFor(token: string): string[] {
  const normalized = normalizeForSearch(token);
  const found = SYNONYM_GROUPS.find((group) => group.some((entry) => normalizeForSearch(entry) === normalized));
  return found ? found.map(normalizeForSearch) : [normalized];
}

export function inferConditionFromQuery(query: string): 'used' | 'new' | 'open-box' | null {
  const text = normalizeForSearch(query);
  if (/كسر زيرو|open box/.test(text)) return 'open-box';
  if (/مستعمل|used|استيراد|second hand/.test(text)) return 'used';
  if (/جديد|new/.test(text)) return 'new';
  return null;
}

/** Does this listing match the query? Every meaningful query token must match. */
export function matchesMarketQuery(listing: MarketListing, query: string): boolean {
  const q = normalizeForSearch(query);
  if (!q) return true;

  const haystack = normalizeForSearch([
    listing.title,
    listing.brand ?? '',
    listing.model ?? '',
    listing.category,
    listing.city ?? '',
    listing.specs ?? '',
    listing.sourceName,
  ].join(' '));

  const tokens = q.split(' ').filter((token) => token.length > 0 && !STOPWORDS.has(token));
  if (tokens.length === 0) return true;

  return tokens.every((token) => {
    if (/^\d+$/.test(token)) return haystack.includes(token);
    return synonymsFor(token).some((synonym) => synonym.length > 0 && haystack.includes(synonym));
  });
}

/** Higher is better; used for relevance sorting. */
export function searchScore(listing: MarketListing, query: string): number {
  const q = normalizeForSearch(query);
  if (!q) return 0;
  const title = normalizeForSearch(listing.title);
  const model = normalizeForSearch(listing.model ?? '');
  const haystack = normalizeForSearch([listing.title, listing.brand ?? '', listing.model ?? '', listing.category, listing.specs ?? ''].join(' '));
  let score = 0;
  if (title.includes(q)) score += 20;
  if (model && (q.includes(model) || model.includes(q))) score += 15;
  const tokens = q.split(' ').filter((token) => token && !STOPWORDS.has(token));
  for (const token of tokens) {
    if (title.includes(token)) score += 3;
    else if (haystack.includes(token)) score += 1;
  }
  if (listing.availability === 'in-stock') score += 1;
  if (listing.priceEgp !== null) score += 0.5;
  if (listing.imageUrl) score += 0.25;
  // Small home-market bias: Alexandria offers surface slightly earlier.
  if (listing.city === 'Alexandria') score += 2;
  return score;
}
