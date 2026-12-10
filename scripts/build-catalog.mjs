#!/usr/bin/env node
/**
 * EgyHardware market catalog builder.
 *
 * Pulls public product feeds from Egyptian stores and classifieds, normalizes
 * every listing, and writes apps/web/lib/market/catalog.json.
 *
 * Polite by design:
 *  - public product APIs / public category pages only
 *  - no login, no anti-bot bypass, no Facebook scraping
 *  - Google Programmable Search is optional (GOOGLE_API_KEY + GOOGLE_CSE_ID)
 *
 * Usage: node scripts/build-catalog.mjs
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const sourcesPath = join(root, 'apps/web/lib/market/sources.json');
const catalogPath = join(root, 'apps/web/lib/market/catalog.json');

const SOURCE_DEFINITIONS = JSON.parse(readFileSync(sourcesPath, 'utf8'));
const sourcesById = new Map(SOURCE_DEFINITIONS.map((source) => [source.id, source]));

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 EgyHardwareBot/1.0 (+https://github.com/RaGAEIDOS/EgyHardware)';
const NOW = new Date().toISOString();

const CATEGORIES = [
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
];

/* ------------------------------------------------------------------ */
/* HTTP                                                                */
/* ------------------------------------------------------------------ */

async function fetchText(url, { timeout = 20000, retries = 1, headers = {} } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        headers: {
          'user-agent': UA,
          'accept-language': 'ar-EG,ar;q=0.9,en;q=0.8',
          accept: 'application/json,text/html,application/xhtml+xml,*/*',
          ...headers,
        },
        signal: controller.signal,
        redirect: 'follow',
      });
      const text = await response.text();
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return text;
    } catch (error) {
      lastError = error;
      if (attempt < retries) await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

async function fetchJson(url, options) {
  const text = await fetchText(url, options);
  return JSON.parse(text);
}

/* ------------------------------------------------------------------ */
/* Text, price and taxonomy                                            */
/* ------------------------------------------------------------------ */

const HTML_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—' };

function decodeHtml(input) {
  return String(input ?? '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    if (entity[0] === '#') {
      const hex = entity[1]?.toLowerCase() === 'x';
      const value = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(value) ? String.fromCodePoint(value) : match;
    }
    return HTML_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

function cleanTitle(input) {
  return decodeHtml(input)
    .replace(/\u00ad/g, '')
    .replace(/\s*[|—–]\s*(amazon\.eg|b\.tech|dubizzle|opensooq|yojad|jumia|noon)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const ARABIC_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };

function toLatinDigits(input) {
  return String(input ?? '').replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_DIGITS[digit] ?? digit);
}

function normalizeArabic(input) {
  return toLatinDigits(input)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function parsePrice(input) {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input === 'number') return Number.isFinite(input) && input > 0 ? Math.round(input) : null;
  const raw = String(input).trim();
  if (!raw) return null;
  if (/اتصل|عند الطلب|سعر عند|call for|price on request|negotiable|قابل للتفاوض/i.test(raw)) return null;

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

  const value = Number.parseFloat(normalized.split('.')[0] === '' ? normalized : normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value);
}

function priceFromSnippet(snippet) {
  if (!snippet) return null;
  const text = toLatinDigits(String(snippet));
  const match = text.match(/(\d[\d.,\s]{2,})\s*(?:egp|جنيه|ج\.م|le\b)/i);
  if (!match) return null;
  return parsePrice(match[1]);
}

const OPEN_BOX_PATTERN = /كسر\s*زيرو|open\s*box|opened\s*box|box\s*opened|refurb|recondition|معاد\s*تجديد/i;
const USED_PATTERN = /مستعمل|مستعمله|استعمال|استيراد|used|like\s*new|pre[-\s]?owned|second[-\s]?hand|original\s*used|grade\s*[ab]\b/i;
const NEW_PATTERN = /جديد|جديده|new\b|sealed|brand\s*new|بالكرتونه/i;

function detectCondition(title, fallback = 'new') {
  const text = normalizeArabic(title);
  if (OPEN_BOX_PATTERN.test(text)) return 'open-box';
  if (USED_PATTERN.test(text)) return 'used';
  if (NEW_PATTERN.test(text)) return 'new';
  return fallback;
}

const CATEGORY_RULES = [
  // Accessories and non-PC items must be caught before the component rules.
  { category: 'Peripherals', pattern: /printer|laserjet|officejet|deskjet|ecotank|smart\s*tank|طابعه|طابعة|keyboard|mouse|headset|headphone|gamepad|controller|webcam|microphone|power\s*strip|extension\s*(?:cord|socket)|surge|\bups\b|adapter|charger|cable|كابل|وصله|مشترك|كيبورد|ماوس|فاره|سماعه|هيدست|دراع|laptop\s*(?:stand|bag|sleeve|cooling\s*pad)|حامل\s*لابتوب|شنطة\s*لابتوب|حقيبة\s*لابتوب/i },
  { category: 'Prebuilt PC', pattern: /prebuilt|pre[-\s]?built|تجميعه|تجميعة|(?:كمبيوتر|كومبيوتر)\s*كامل|gaming\s*pc|desktop\s*pc|tower\s*pc|mini\s*pc|all[\s-]*in[\s-]*one|ready\s*pc|pc\s*bundle|workstation(?!\s*laptop)|ورك\s*ستيشن|كمبيوتر\s*جيمنج|جهاز\s*كمبيوتر|باندل|\bbundle\b|(?:سيت|set)\s*(?:[اأ]ب|up)|gaming\s*setup|tower\s*(?:server|workstation)\b|(?:hp|dell|lenovo|compaq|fujitsu)\s+(?:[a-z0-9-]+\s+){0,4}tower\b(?![^|]*\b(?:case|chassis)\b)|(?:كمبيوتر|كومبيوتر|جهاز).{0,60}(?:رام|ram).{0,60}(?:هارد|ssd|hdd)|كيسة.*(?:core|ryzen|رام|ram)|(?:hp|dell|lenovo)\s*aio|aio\s*(?:pc|computer|desktop)|prodesk|elitedesk|optiplex|thinkcentre|veriton|ديسك\s*توب|كمبيوتر\s*مكتبي|جهاز\s*تجميع|تجميع\s*(?:core|ryzen|كمبيوتر)/i },
  { category: 'Laptop', pattern: /\blaptop\b|\bnotebook\b|macbook|thinkpad|ideapad|elitebook|probook|latitude|victus|legion|pavilion|aspire|vivobook|zenbook|surface\s*laptop|omnibook|inspiron|expertbook|travelmate|precision\s*\d|zbook|raider|ge66|ge76|katana|msi\s*cyborg|msi\s*crosshair|msi\s*prestige|zephyrus|aorus\s*master\s*16\b|\bloq\b|لابتوب|لاب\s*توب|hp\s*8[0-9]{3}[wp]|\b(?:t420|t430|t440|t450|t460|t470|t480|t490|t580|x1\s*carbon|6470b|6570b|650\s*g1|7490|5480|e5470|840\s*g\d|850\s*g\d|[3-9]\d{2}\s?g\d)\b|core\s*i[3579].*(?:رام|ram).*(?:hdd|ssd|هارد)/i },
  { category: 'GPU', pattern: /\bgpu\b|graphics?\s*card|\bvga\b|geforce|\brtx\b|\bgtx\b|\brx\s?\d{3,4}\b|quadro|radeon|كارت\s*شاشه|كرت\s*شاشه|كروت\s*شاشه|كارت\s*جرافيك|كرت\s*جرافيك/i },
  { category: 'Cooling', pattern: /cpu[\s-]*(?:air[\s-]*)?cooler|air\s*cooler|liquid\s*cool|\baio\b|heatsink|thermal\s*(?:paste|grease|compound)|cpu\s*fan|cpu\s*bracket|anti[-\s]*bending/i },
  { category: 'CPU', pattern: /\bcpu\b|processor|ryzen|threadripper|\bepyc\b|core\s*i[3579]|core\s*ultra|pentium|celeron|xeon|athlon|معالج|بروسيسور/i },
  { category: 'Motherboard', pattern: /motherboard|mainboard|\bmobo\b|\b(?:a320|a520|a620|b450|b550|b650e?|b760|b660|b560|b460|h410|h510|h610|h770|z690|z790|x470|x570|x670e?|x870e?|trx40|wrx80)[a-z]?\b|ماذربورد|لوحه\s*ام/i },
  { category: 'RAM', pattern: /\bram\b|memory|ddr[345]|رام|ذاكره\s*عشوائيه|ذاكرة\s*عشوائية/i },
  { category: 'SSD', pattern: /\bssd\b|nvme|m\.2|solid\s*state|هارد\s*ssd/i },
  { category: 'HDD', pattern: /\bhdd\b|hard\s*drive|hard\s*disk|هارد\s*ديسك|ديسك\s*صلب/i },
  { category: 'Cooling', pattern: /case\s*fans?|(?:\d{2,3}\s*mm).{0,24}\bfans?\b|\bfans?\b.{0,24}\d{2,3}\s*mm/i },
  { category: 'Case', pattern: /\bcase\b|chassis|mid\s*tower|full\s*tower|صندوق|كيسه/i },
  { category: 'PSU', pattern: /\bpsu\b|power\s*supply|80\s*plus|80\+|باور\s*سبلاي|مزود\s*طاقه|واط|\b\d{3,4}\s*w\b/i },
  { category: 'Cooling', pattern: /cooler|cooling|\baio\b|liquid\s*cool|air\s*cool|heatsink|fan\s*kit|\bblade\b|مبرد|مروحه|تبريد/i },
  { category: 'Monitor', pattern: /monitor|\bdisplay\b|\bscreen\b|شاشه|مونيتور|بوصه/i },
];

const STORE_CATEGORY_MAP = [
  [/graphic|vga|gpu/i, 'GPU'],
  [/processor|cpu/i, 'CPU'],
  [/memory|ram/i, 'RAM'],
  [/motherboard|mainboard/i, 'Motherboard'],
  [/power\s*suppl|psu/i, 'PSU'],
  [/cooling|cooler|fan/i, 'Cooling'],
  [/case|chassis/i, 'Case'],
  [/monitor|display/i, 'Monitor'],
  [/laptop|notebook/i, 'Laptop'],
  [/bundle|prebuilt|desktop|tower|all\s*in\s*one/i, 'Prebuilt PC'],
  [/ssd|solid\s*state/i, 'SSD'],
  [/hdd|hard\s*drive|storage/i, 'HDD'],
  [/keyboard|mouse|headset|accessor/i, 'Peripherals'],
  [/used\s*part/i, null],
];

function detectCategory(title, storeCategories = []) {
  const text = normalizeArabic(title);
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(text)) return rule.category;
  }
  for (const category of storeCategories) {
    for (const [pattern, mapped] of STORE_CATEGORY_MAP) {
      if (pattern.test(category)) {
        if (mapped) return mapped;
      }
    }
  }
  return 'Other';
}

const BRANDS = [
  'ASUS', 'MSI', 'Gigabyte', 'ZOTAC', 'Sapphire', 'XFX', 'PowerColor', 'EVGA', 'Palit', 'Gainward', 'INNO3D', 'PNY', 'Colorful',
  'Corsair', 'Kingston', 'G.Skill', 'TeamGroup', 'Team Group', 'Crucial', 'ADATA', 'Lexar', 'Samsung', 'Western Digital', 'WD',
  'Seagate', 'Toshiba', 'Intel', 'AMD', 'NVIDIA', 'Dell', 'HP', 'Lenovo', 'Acer', 'Apple', 'Microsoft', 'Huawei', 'Fujitsu',
  'Logitech', 'Razer', 'SteelSeries', 'Fantech', 'Redragon', 'Cooler Master', 'NZXT', 'Lian Li', 'Phanteks', 'Thermaltake',
  'DeepCool', 'be quiet!', 'Seasonic', 'Super Flower', 'Antec', 'Aerocool', 'Lian-Li', 'DarkFlash', 'Xigmatek', 'Aigo',
];

function parseBrand(title, storeBrand) {
  if (storeBrand) return decodeHtml(storeBrand).trim();
  const text = title.toLowerCase();
  for (const brand of BRANDS) {
    if (text.includes(brand.toLowerCase())) return brand;
  }
  if (/\brtx\b|\bgtx\b|geforce/i.test(title)) return 'NVIDIA';
  if (/\bryzen\b|\bradeon\b/i.test(title)) return 'AMD';
  return null;
}

function parseSocket(text) {
  const match = normalizeArabic(text).match(/\b(am5|am4|am3\+?|lga\s?-?\s?(?:1700|1851|1200|1151|1150|2066|2011)|strx4|str4|tr4)\b/i);
  if (!match) return null;
  return match[1].toUpperCase().replace(/\s+/g, '').replace('LGA', 'LGA');
}

function parseRamType(text) {
  const match = normalizeArabic(text).match(/\bddr\s?([345])\b/i);
  return match ? `DDR${match[1]}` : null;
}

function parseWattage(text) {
  const match = normalizeArabic(text).match(/(\d{3,4})\s?(?:w\b|watt|واط)/i);
  return match ? Number.parseInt(match[1], 10) : null;
}

function parseFormFactor(text) {
  const normalized = normalizeArabic(text);
  if (/mini[\s-]?itx|\bitx\b/i.test(normalized)) return 'ITX';
  if (/micro[\s-]?atx|matx|m-atx/i.test(normalized)) return 'mATX';
  if (/\batx\b/i.test(normalized)) return 'ATX';
  return null;
}

function parseCapacityGb(text, allowBareG = false) {
  const units = allowBareG ? '(gb|gib|tb|tib|g)' : '(gb|gib|tb|tib)';
  const match = normalizeArabic(text).match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${units}\\b`, 'i'));
  if (!match) return null;
  const value = Number.parseFloat(match[1]);
  const unit = match[2].toLowerCase();
  return unit.startsWith('t') ? Math.round(value * 1024) : Math.round(value);
}

function parseCpuModel(title) {
  const text = normalizeArabic(title);
  const ryzen = text.match(/\bryzen\s?([3579])\s?(\d{4}[a-z0-9]*)/i);
  if (ryzen) return `Ryzen ${ryzen[1]} ${ryzen[2].toUpperCase()}`;
  const intel = text.match(/\bi([3579])[-\s]?(\d{4,5}[a-z]*)/i);
  if (intel) return `i${intel[1]}-${intel[2].toUpperCase()}`;
  const ultra = text.match(/\b(ultra\s?[579]\s?\d{3}[a-z]*)/i);
  if (ultra) return ultra[1].toUpperCase();
  return null;
}

function parseGpuModel(title) {
  const text = normalizeArabic(title);
  const nvidia = text.match(/\b(rtx|gtx|gt)\s*[™®]?\s*(\d{3,4})\s?(ti|super)?/i);
  if (nvidia) return `${nvidia[1].toUpperCase()} ${nvidia[2]}${nvidia[3] ? ` ${nvidia[3].toUpperCase()}` : ''}`;
  const amd = text.match(/\b(rx)\s*[™®]?\s*(\d{3,4})\s?(xt|gre|xtx)?/i);
  if (amd) return `${amd[1].toUpperCase()} ${amd[2]}${amd[3] ? ` ${amd[3].toUpperCase()}` : ''}`;
  return null;
}

function parseLaptopModel(title, brand) {
  const text = normalizeArabic(title);
  const series = text.match(/\b(latitude|thinkpad|ideapad|elitebook|probook|macbook(?:\s?(?:pro|air))?|vivobook|zenbook|legion|victus|pavilion|aspire|surface|precision|zbook|omnibook|inspiron|expertbook|travelmate|rog\s*strix|tuf\s*gaming|nitro)\s*([a-z0-9-]{2,})?/i);
  if (series) {
    const number = series[2] && !/^(laptop|notebook|gaming|pro|air)$/i.test(series[2]) ? ` ${series[2].toUpperCase()}` : '';
    return `${brand ?? ''} ${series[1].replace(/\s+/g, ' ').toUpperCase()}${number}`.trim();
  }
  return null;
}

function parseModel(title, category, brand) {
  if (category === 'GPU') return parseGpuModel(title);
  if (category === 'CPU') return parseCpuModel(title);
  if (category === 'Laptop') return parseLaptopModel(title, brand) ?? parseCpuModel(title);
  if (category === 'RAM') {
    const type = parseRamType(title);
    const capacity = parseCapacityGb(title);
    const speed = normalizeArabic(title).match(/\b(\d{4})\s?mhz\b/i);
    const parts = [type, capacity ? `${capacity}GB` : null, speed ? `${speed[1]}MHz` : null].filter(Boolean);
    return parts.length ? parts.join(' ') : null;
  }
  if (category === 'SSD') {
    const capacity = parseCapacityGb(title);
    const interfaceName = /nvme/i.test(title) ? 'NVMe' : /sata/i.test(title) ? 'SATA' : null;
    return [capacity ? `${capacity >= 1024 ? capacity / 1024 : capacity}${capacity >= 1024 ? 'TB' : 'GB'}` : null, interfaceName].filter(Boolean).join(' ') || null;
  }
  if (category === 'HDD') {
    const capacity = parseCapacityGb(title);
    return capacity ? `${capacity >= 1024 ? capacity / 1024 : capacity}${capacity >= 1024 ? 'TB' : 'GB'}` : null;
  }
  if (category === 'PSU') {
    const wattage = parseWattage(title);
    if (!wattage) return null;
    const efficiency = normalizeArabic(title).match(/80\s*\+?\s*(bronze|silver|gold|platinum|titanium)/i);
    return `${wattage}W${efficiency ? ` ${efficiency[1].toUpperCase()}` : ''}`;
  }
  if (category === 'Motherboard') {
    const chipset = normalizeArabic(title).match(/\b(a320|a520|a620|b450|b550|b650e?|b760|b660|b560|b460|h410|h510|h610|h770|z690|z790|x470|x570|x670e?|x870e?|trx40|wrx80)\b/i);
    if (chipset) return chipset[1].toUpperCase();
  }
  if (category === 'Monitor') {
    const text = normalizeArabic(title);
    const inch = text.match(/(\d{2}(?:\.\d)?)\s?(?:inch|"|بوصه|بوصة)/i);
    const resolution = /\b(4k|uhd)\b/i.test(text) ? '4K' : /\b(1440p|qhd|2k)\b/i.test(text) ? '1440p' : /\b(1080p|fhd)\b/i.test(text) ? '1080p' : null;
    const refresh = text.match(/\b(\d{2,3})\s?hz\b/i);
    const parts = [inch ? `${inch[1]}"` : null, resolution, refresh ? `${refresh[1]}Hz` : null].filter(Boolean);
    return parts.length ? parts.join(' ') : null;
  }
  return null;
}

function parseSpecs(title, category) {
  const parts = [];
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
  return parts.length ? parts.join(' · ') : null;
}

const CITY_MAP = {
  // Governorates (all 27)
  القاهره: 'Cairo', cairo: 'Cairo',
  الجيزه: 'Giza', giza: 'Giza',
  الاسكندريه: 'Alexandria', alexandria: 'Alexandria',
  الدقهليه: 'Dakahlia', dakahlia: 'Dakahlia',
  'البحر الاحمر': 'Red Sea', البحرالاحمر: 'Red Sea', 'red sea': 'Red Sea', redsea: 'Red Sea',
  البحيره: 'Beheira', beheira: 'Beheira',
  الفيوم: 'Fayoum', fayoum: 'Fayoum',
  الغربيه: 'Gharbia', gharbia: 'Gharbia',
  الاسماعيليه: 'Ismailia', ismailia: 'Ismailia',
  المنوفيه: 'Monufia', monufia: 'Monufia',
  المنيا: 'Minya', minya: 'Minya',
  القليوبيه: 'Qalyubia', qalyubia: 'Qalyubia',
  'الوادي الجديد': 'New Valley', الواديالجديد: 'New Valley', 'new valley': 'New Valley', newvalley: 'New Valley',
  السويس: 'Suez', suez: 'Suez',
  اسوان: 'Aswan', aswan: 'Aswan',
  اسيوط: 'Asyut', asyut: 'Asyut',
  'بني سويف': 'Beni Suef', بنيسويف: 'Beni Suef', 'beni suef': 'Beni Suef', benisuef: 'Beni Suef',
  بورسعيد: 'Port Said', 'بور سعيد': 'Port Said', 'port said': 'Port Said', portsaid: 'Port Said',
  دمياط: 'Damietta', damietta: 'Damietta',
  الشرقيه: 'Sharqia', sharqia: 'Sharqia',
  'جنوب سيناء': 'South Sinai', جنوبسيناء: 'South Sinai', 'south sinai': 'South Sinai', southsinai: 'South Sinai',
  'كفر الشيخ': 'Kafr El Sheikh', كفرالشيخ: 'Kafr El Sheikh', 'kafr el sheikh': 'Kafr El Sheikh', kafrelsheikh: 'Kafr El Sheikh',
  مطروح: 'Matrouh', matrouh: 'Matrouh',
  الاقصر: 'Luxor', luxor: 'Luxor',
  قنا: 'Qena', qena: 'Qena',
  'شمال سيناء': 'North Sinai', شمالسيناء: 'North Sinai', 'north sinai': 'North Sinai', northsinai: 'North Sinai',
  سوهاج: 'Sohag', sohag: 'Sohag',
  // City aliases mapped to their governorates
  المنصوره: 'Dakahlia', mansoura: 'Dakahlia',
  الغردقه: 'Red Sea', hurghada: 'Red Sea',
  طنطا: 'Gharbia', tanta: 'Gharbia',
  الزقازيق: 'Sharqia', zagazig: 'Sharqia',
  // Standalone cities
  '6th of october': '6th of October', '6 اكتوبر': '6th of October', '6thofoctober': '6th of October',
  'شرم الشيخ': 'Sharm El Sheikh', 'sharm el sheikh': 'Sharm El Sheikh', sharmelsheikh: 'Sharm El Sheikh',
};

function normalizeCity(input) {
  if (!input) return null;
  const key = normalizeArabic(input).replace(/\s+/g, ' ').trim();
  return CITY_MAP[key] ?? CITY_MAP[key.replace(/\s+/g, '')] ?? null;
}

function cityFromTitle(title) {
  const normalized = normalizeArabic(title);
  for (const [key, city] of Object.entries(CITY_MAP)) {
    if (key.length < 4) continue;
    if (normalized.includes(key)) return city;
  }
  return null;
}

function slugify(input) {
  return normalizeArabic(input)
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'item';
}

function stableId(...parts) {
  const value = parts.join('|');
  let hash = 5381;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 33) ^ value.charCodeAt(i);
  return `l${(hash >>> 0).toString(36)}`;
}

function normalizeUrl(raw) {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|ref|source|mc_|_gl)/i.test(key)) url.searchParams.delete(key);
    }
    let value = url.toString();
    value = value.replace(/\/$/, '');
    return value;
  } catch {
    return null;
  }
}

function isWantedAd(title) {
  const normalized = normalizeArabic(title);
  return /^(?:مطلوب|wanted|طلب\s+شراء)(?:\s|$)/i.test(normalized) || /مطلوب\s+(?:رام|كارت|معالج|لابتوب|شاشة|باور|ماذربورد)/i.test(title);
}

const NON_PC_PATTERN =
  /stand\s*mixer|blender|air\s*fryer|microwave|kettle|toaster|coffee\s*machine|vacuum\s*cleaner|washing\s*machine|refrigerator|dishwasher|hair\s*dryer|straightener|water\s*dispenser|home\s*appliance|kitchen\s*appliance|juicer|grill|portable\s*fan|rechargeable\s*fan|electric\s*heater|خلاط|محضر\s*طعام|غلاية|ميكروويف|مكنسة|غسالة|ثلاجة|مكواة|سشوار/i;

/* ------------------------------------------------------------------ */
/* Raw listing normalization                                           */
/* ------------------------------------------------------------------ */

function sourceMetadata(sourceId) {
  const source = sourcesById.get(sourceId);
  return {
    name: source?.name ?? sourceId,
    nameAr: source?.nameAr ?? source?.name ?? sourceId,
    type: source?.type ?? 'store',
  };
}

const MIN_CATEGORY_PRICE = {
  CPU: 200,
  GPU: 300,
  RAM: 80,
  Motherboard: 300,
  SSD: 100,
  HDD: 100,
  PSU: 200,
  Case: 100,
  Cooling: 50,
  Monitor: 200,
  Laptop: 2000,
  'Prebuilt PC': 1500,
  Peripherals: 20,
};

function normalizeListing(raw) {
  const title = cleanTitle(raw.title);
  if (!title || title.length < 3) return null;
  if (isWantedAd(title) || NON_PC_PATTERN.test(title)) return null;

  const detected = detectCategory(title, raw.storeCategories ?? []);
  const category = detected !== 'Other' ? detected : raw.category && CATEGORIES.includes(raw.category) ? raw.category : 'Other';
  if (!CATEGORIES.includes(category)) return null;

  const url = normalizeUrl(raw.url);
  if (!url) return null;

  const source = sourceMetadata(raw.sourceId);
  const fallbackCondition = raw.defaultCondition && raw.defaultCondition !== 'mixed' ? raw.defaultCondition : source.type === 'classified' ? 'used' : 'new';
  const condition = raw.condition ?? detectCondition(title, fallbackCondition);
  if (!['new', 'used', 'open-box'].includes(condition)) return null;
  const brand = parseBrand(title, raw.brand);
  const model = parseModel(title, category, brand);
  const specs = parseSpecs(title, category);
  const priceEgp = raw.priceEgp ?? null;
  if (priceEgp !== null && priceEgp < (MIN_CATEGORY_PRICE[category] ?? 1)) return null;
  if (priceEgp !== null && priceEgp > 1_500_000) return null;
  const city = normalizeCity(raw.city) ?? cityFromTitle(title);
  const availability = raw.availability ?? (source.type === 'classified' ? 'in-stock' : 'unknown');

  return {
    id: stableId(raw.sourceId, url),
    sourceId: raw.sourceId,
    sourceName: raw.sourceNameOverride ?? source.name,
    sourceNameAr: raw.sourceNameOverride ?? source.nameAr,
    sourceType: source.type,
    title,
    url,
    category,
    condition,
    priceEgp,
    city,
    imageUrl: raw.imageUrl ?? null,
    brand,
    model,
    specs,
    socket: parseSocket(title) ?? null,
    ramType: parseRamType(title) ?? null,
    wattage: parseWattage(title) ?? null,
    formFactor: parseFormFactor(title) ?? null,
    capacityGb: parseCapacityGb(title, category === 'GPU') ?? null,
    seller: raw.seller ?? source.name,
    availability,
    firstSeen: NOW,
    lastSeen: NOW,
    lastChecked: NOW,
    isLive: true,
    isNew: true,
  };
}

/* ------------------------------------------------------------------ */
/* Providers                                                           */
/* ------------------------------------------------------------------ */

function wooAttribute(product, name) {
  const attribute = (product.attributes ?? []).find((entry) => String(entry.name ?? '').toLowerCase() === name.toLowerCase());
  return attribute?.terms?.map((term) => term.name).filter(Boolean).join(', ') ?? null;
}

async function crawlWoo(feed) {
  const products = [];
  for (let page = 1; page <= feed.pages; page += 1) {
    const params = new URLSearchParams({ per_page: '100', page: String(page), orderby: 'date', order: 'desc' });
    if (feed.category) params.set('category', feed.category);
    const text = await fetchText(`${feed.base}/wp-json/wc/store/v1/products?${params.toString()}`, { timeout: 30000, retries: 1 });
    const items = JSON.parse(text);
    if (!Array.isArray(items) || items.length === 0) break;
    products.push(...items);
    if (items.length < 100) break;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return products.slice(0, feed.max * 3).flatMap((product) => {
    const minor = Number(product.prices?.currency_minor_unit ?? 0);
    const price = Number(product.prices?.price);
    const priceEgp = Number.isFinite(price) && price > 0 ? Math.round(price / 10 ** minor) : null;
    const categories = (product.categories ?? []).map((category) => decodeHtml(category.name));
    const storeBrand = wooAttribute(product, 'Brand');
    const conditionAttr = wooAttribute(product, 'Condition');
    const condition = conditionAttr ? detectCondition(conditionAttr, feed.defaultCondition) : undefined;
    return {
      sourceId: feed.sourceId,
      title: product.name,
      url: product.permalink,
      priceEgp,
      imageUrl: product.images?.[0]?.src ?? product.images?.[0]?.thumbnail ?? null,
      city: product.store_city ?? feed.defaultCity ?? null,
      storeCategories: categories,
      brand: storeBrand,
      condition,
      defaultCondition: feed.defaultCondition,
      availability: product.is_in_stock === true ? 'in-stock' : product.is_in_stock === false ? 'out-of-stock' : 'unknown',
    };
  });
}

async function crawlShopify(feed) {
  const products = [];
  for (let page = 1; page <= feed.pages; page += 1) {
    const text = await fetchText(`${feed.base}/products.json?limit=250&page=${page}`, { timeout: 30000, retries: 1 });
    const parsed = JSON.parse(text);
    const items = parsed.products ?? [];
    if (items.length === 0) break;
    products.push(...items);
    if (items.length < 250) break;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return products.slice(0, feed.max * 4).flatMap((product) => {
    const variant = (product.variants ?? []).find((entry) => Number(entry.price) > 0) ?? product.variants?.[0];
    const priceEgp = variant ? parsePrice(variant.price) : null;
    const tags = (product.tags ?? []).join(' ');
    const titleAndType = `${product.title ?? ''} ${product.product_type ?? ''} ${tags}`;
    return {
      sourceId: feed.sourceId,
      title: product.title,
      url: `${feed.base}/products/${product.handle}`,
      priceEgp,
      imageUrl: product.images?.[0]?.src ?? null,
      city: feed.defaultCity ?? null,
      storeCategories: [product.product_type ?? '', ...(product.tags ?? [])].filter(Boolean),
      brand: product.vendor ?? null,
      condition: detectCondition(titleAndType, feed.defaultCondition),
      defaultCondition: feed.defaultCondition,
      availability: variant?.available === false ? 'out-of-stock' : variant?.available === true ? 'in-stock' : 'unknown',
    };
  });
}

function stripTags(input) {
  return decodeHtml(String(input ?? '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function parseOpenCartCards(html) {
  const chunks = html.split(/<div\s+class="product-layout[^"]*"[^>]*data-product-id="/i).slice(1);
  const cards = [];
  for (const chunk of chunks) {
    const name = chunk.match(/<div\s+class="name"><a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!name) continue;
    const priceBlock =
      chunk.match(/<span\s+class="price-(?:new|normal)">([\s\S]*?)<\/span>/i) ??
      chunk.match(/<div\s+class="price">([\s\S]*?)<\/div>/i);
    // Prefer lazy-loaded data-src; never keep inline placeholder data: URIs.
    const lazyImage = chunk.match(/data-src="([^"]+)"/i);
    const eagerImage = [...chunk.matchAll(/<img\s+src="([^"]+)"/gi)]
      .map((match) => match[1])
      .find((candidate) => !candidate.startsWith('data:'));
    const imageUrl = [lazyImage?.[1], eagerImage].find((candidate) => candidate && !candidate.startsWith('data:')) ?? null;
    const brand = chunk.match(/<span\s+class="stat-1[^"]*">[\s\S]*?<a\s+href="[^"]*">([\s\S]*?)<\/a>/i);
    cards.push({
      title: stripTags(name[2]),
      url: name[1],
      priceEgp: parsePrice(stripTags(priceBlock?.[1] ?? '')),
      imageUrl,
      brand: brand ? stripTags(brand[1]) : null,
      availability: /out\s*of\s*stock|sold\s*out/i.test(chunk) ? 'out-of-stock' : 'in-stock',
    });
  }
  return cards;
}

async function crawlOpenCart(feed) {
  const out = [];
  const seen = new Set();
  for (const page of feed.pages) {
    for (let pageNo = 1; pageNo <= (feed.pagesPerCategory ?? 3); pageNo += 1) {
      const url = new URL(page.url);
      url.searchParams.set('limit', '100');
      if (pageNo > 1) url.searchParams.set('page', String(pageNo));
      let html;
      try {
        html = await fetchText(url.toString(), { timeout: 30000, retries: 1 });
      } catch (error) {
        feed.errors.push(`${url}: ${error.message}`);
        break;
      }
      const cards = parseOpenCartCards(html);
      let added = 0;
      for (const card of cards) {
        let productUrl = card.url;
        let productKey = productUrl;
        try {
          const parsed = new URL(productUrl);
          const slug = parsed.pathname.split('/').filter(Boolean).pop();
          if (slug && !/^index\.php$/i.test(slug)) {
            productKey = slug.toLowerCase();
            productUrl = new URL(`/${slug}`, parsed.origin).toString();
          }
        } catch {
          // Keep the original URL when parsing fails.
        }
        if (seen.has(productKey)) continue;
        seen.add(productKey);
        added += 1;
        out.push({
          ...card,
          url: productUrl,
          sourceId: feed.sourceId,
          city: feed.defaultCity ?? null,
          storeCategories: page.category ? [page.category] : [],
          condition: detectCondition(card.title, feed.defaultCondition),
          defaultCondition: feed.defaultCondition,
        });
      }
      if (added === 0 || cards.length < 100) break;
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
  return out;
}

function extractJsonLd(html) {
  const nodes = [];
  const regex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html))) {
    try {
      nodes.push(JSON.parse(match[1].trim()));
    } catch {
      // Some sites ship invalid JSON-LD; skip that block.
    }
  }
  return nodes;
}

function flattenJsonLd(node, out = []) {
  if (Array.isArray(node)) {
    for (const entry of node) flattenJsonLd(entry, out);
    return out;
  }
  if (!node || typeof node !== 'object') return out;
  out.push(node);
  if (node['@graph']) flattenJsonLd(node['@graph'], out);
  if (node.itemListElement) flattenJsonLd(node.itemListElement, out);
  if (node.item) flattenJsonLd(node.item, out);
  if (node.offers) flattenJsonLd(node.offers, out);
  return out;
}

function jsonLdAvailability(value) {
  if (!value) return 'unknown';
  if (/InStock/i.test(value)) return 'in-stock';
  if (/OutOfStock|SoldOut/i.test(value)) return 'out-of-stock';
  return 'unknown';
}

async function crawlYojad(feed) {
  const out = [];
  for (const page of feed.pages) {
    try {
      const html = await fetchText(page.url, { timeout: 30000, retries: 1 });
      const nodes = flattenJsonLd(extractJsonLd(html));
      const product = nodes.find((node) => String(node['@type']).includes('Product'));
      const aggregate = product?.offers;
      const offers = Array.isArray(aggregate?.offers) ? aggregate.offers : [];
      for (const offer of offers) {
        if (!offer?.url || !offer?.name) continue;
        out.push({
          sourceId: feed.sourceId,
          title: offer.name,
          url: offer.url,
          priceEgp: parsePrice(offer.price),
          imageUrl: offer.image ?? null,
          city: page.city ?? null,
          condition: detectCondition(offer.name, 'used'),
          defaultCondition: 'used',
          availability: jsonLdAvailability(offer.availability),
          storeCategories: page.category ? [page.category] : [],
        });
      }
    } catch (error) {
      feed.errors.push(`${page.url}: ${error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return out;
}

async function crawlOpenSooq(feed) {
  const out = [];
  for (const page of feed.pages) {
    try {
      const html = await fetchText(page.url, { timeout: 30000, retries: 1 });
      const nodes = flattenJsonLd(extractJsonLd(html));
      const products = nodes.filter((node) => String(node['@type']).includes('Product'));
      for (const product of products) {
        const image = Array.isArray(product.image) ? product.image[0] : product.image;
        out.push({
          sourceId: feed.sourceId,
          title: product.name,
          url: product.url,
          priceEgp: parsePrice(product.offers?.price ?? product.offers?.lowPrice),
          imageUrl: typeof image === 'string' ? image : image?.url ?? null,
          city: page.city ?? null,
          condition: detectCondition(product.name, 'used'),
          defaultCondition: 'used',
          availability: jsonLdAvailability(product.offers?.availability),
          storeCategories: page.category ? [page.category] : [],
        });
      }
    } catch (error) {
      feed.errors.push(`${page.url}: ${error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return out;
}

/* Rigawy: collect public listing URLs from index pages + sitemap, then read
   the structured JSON-LD Product block on each listing detail page. */
async function crawlRigawy(feed) {
  const out = [];
  const seenLinks = new Set();
  const links = [];

  for (const page of feed.pages) {
    try {
      const html = await fetchText(page.url, { timeout: 30000, retries: 1 });
      for (const [, href] of html.matchAll(/href="(\/en\/listings\/[^"#?]+-ID[a-f0-9-]{36})"/g)) {
        if (seenLinks.has(href)) continue;
        seenLinks.add(href);
        links.push(href);
      }
    } catch (error) {
      feed.errors.push(`${page.url}: ${error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }

  try {
    const xml = await fetchText('https://rigawy.com/sitemap.xml', { timeout: 30000, retries: 1 });
    for (const [, href] of xml.matchAll(/<loc>(https:\/\/rigawy\.com\/en\/listings\/[^<]+)<\/loc>/g)) {
      const path = new URL(href).pathname;
      if (seenLinks.has(path)) continue;
      seenLinks.add(path);
      links.push(path);
    }
  } catch (error) {
    feed.errors.push(`sitemap: ${error.message}`);
  }

  for (const href of links.slice(0, feed.max)) {
    try {
      const html = await fetchText(`https://rigawy.com${href}`, { timeout: 30000, retries: 1 });
      const nodes = flattenJsonLd(extractJsonLd(html));
      const product = nodes.find((node) => String(node['@type']).includes('Product'));
      if (!product?.name) continue;
      const offers = Array.isArray(product.offers?.offers) ? product.offers.offers : [product.offers];
      const offer = offers.find((entry) => entry && entry.price) ?? offers[0];
      const image = Array.isArray(product.image) ? product.image[0] : product.image;
      out.push({
        sourceId: feed.sourceId,
        title: product.name,
        url: offer?.url ?? product.url ?? `https://rigawy.com${href}`,
        priceEgp: parsePrice(offer?.price ?? null),
        imageUrl: typeof image === 'string' ? image : null,
        city: null,
        condition: detectCondition(`${product.name} ${offer?.itemCondition ?? ''}`, 'used'),
        defaultCondition: 'used',
        availability: jsonLdAvailability(offer?.availability),
        storeCategories: product.category ? [product.category] : [],
      });
    } catch (error) {
      feed.errors.push(`${href}: ${error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Google Programmable Search (optional)                               */
/* ------------------------------------------------------------------ */

const GOOGLE_QUERIES = [
  'used graphics card Egypt EGP',
  'كارت شاشة مستعمل مصر سعر',
  'used laptop Egypt EGP',
  'لابتوب مستعمل مصر سعر',
  'used motherboard Egypt',
  'معالج مستعمل مصر',
  'used RAM DDR4 Egypt',
  'used power supply Egypt',
  'open box GPU Egypt',
  'استيراد لابتوب مصر',
  'RTX 3060 مستعمل مصر',
  'RTX 4060 مصر سعر',
  'RX 6600 مستعمل مصر',
  'i5 12400F مصر',
  'Ryzen 5 5600 مصر',
  'B550 motherboard Egypt',
  'SSD 1TB مصر سعر',
  'monitor 144hz مصر مستعمل',
  'used PC parts Egypt',
  'قطع كمبيوتر مستعملة مصر',
];

async function crawlGoogle() {
  const key = process.env.GOOGLE_API_KEY;
  const cx = process.env.GOOGLE_CSE_ID;
  if (!key || !cx) return { listings: [], errors: ['Google CSE keys not configured'] };

  const listings = [];
  const errors = [];
  for (const query of GOOGLE_QUERIES) {
    try {
      const params = new URLSearchParams({ key, cx, q: query, num: '10', gl: 'eg', hl: 'ar', dateRestrict: 'm6' });
      const json = await fetchJson(`https://www.googleapis.com/customsearch/v1?${params.toString()}`, { timeout: 15000, retries: 1 });
      for (const item of json.items ?? []) {
        if (!item.link || !item.title) continue;
        let domain = '';
        try {
          domain = new URL(item.link).hostname.replace(/^www\./, '');
        } catch {
          continue;
        }
        if (/google\.|youtube\.|facebook\.com|instagram\.com|tiktok\.com|twitter\.com|x\.com|linkedin\.com/i.test(domain)) continue;
        const known = SOURCE_DEFINITIONS.find((source) => source.domain && (domain === source.domain.replace(/^www\./, '') || domain.endsWith(`.${source.domain.replace(/^www\./, '')}`)));
        const sourceId = known?.id ?? `web-${slugify(domain)}`;
        const title = decodeHtml(item.title).replace(/\s*[|\-–]\s*[^|]{0,60}$/, '').trim();
        const category = detectCategory(`${title} ${item.snippet ?? ''}`);
        if (category === 'Other') continue;
        listings.push({
          sourceId,
          sourceNameOverride: domain,
          title,
          url: item.link,
          priceEgp: priceFromSnippet(item.snippet),
          imageUrl: item.pagemap?.cse_thumbnail?.[0]?.src ?? item.pagemap?.cse_image?.[0]?.src ?? null,
          city: cityFromTitle(`${title} ${item.snippet ?? ''}`),
          condition: detectCondition(`${title} ${item.snippet ?? ''}`, 'used'),
          defaultCondition: 'used',
          availability: 'unknown',
          category,
        });
      }
    } catch (error) {
      errors.push(`${query}: ${error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  return { listings, errors };
}

/* ------------------------------------------------------------------ */
/* Feed definitions                                                    */
/* ------------------------------------------------------------------ */

const FEEDS = [
  {
    type: 'woo',
    sourceId: 'pctech-eg',
    base: 'https://pctech-eg.com',
    pages: 3,
    max: 150,
    defaultCondition: 'new',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'alfath-technology',
    base: 'https://alfathtechnology.com',
    pages: 3,
    max: 160,
    category: '254',
    defaultCondition: 'used',
    defaultCity: 'Alexandria',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'awfarlak',
    base: 'https://www.awfarlak.com',
    pages: 1,
    max: 70,
    defaultCondition: 'used',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'uptodate',
    base: 'https://uptodate.store',
    pages: 2,
    max: 80,
    defaultCondition: 'new',
    defaultCity: 'Alexandria',
    errors: [],
  },
  {
    type: 'shopify',
    sourceId: 'kimostore',
    base: 'https://kimostore.net',
    pages: 3,
    max: 110,
    defaultCondition: 'new',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'shopify',
    sourceId: 'compumarts',
    base: 'https://www.compumarts.com',
    pages: 2,
    max: 60,
    defaultCondition: 'new',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'shopify',
    sourceId: 'rebuybox',
    base: 'https://www.rebuy-box.com',
    pages: 2,
    max: 60,
    defaultCondition: 'open-box',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'paragon-computer',
    base: 'https://paragoncomputer.com',
    pages: 3,
    max: 150,
    defaultCondition: 'new',
    defaultCity: 'Alexandria',
    errors: [],
  },
  {
    type: 'opencart',
    sourceId: 'maximum-hardware',
    pages: [
      { url: 'https://maximumhardware.store/processors', category: 'CPU' },
      { url: 'https://maximumhardware.store/motherboards', category: 'Motherboard' },
      { url: 'https://maximumhardware.store/memory', category: 'RAM' },
      { url: 'https://maximumhardware.store/graphic-card', category: 'GPU' },
      { url: 'https://maximumhardware.store/ssd', category: 'SSD' },
      { url: 'https://maximumhardware.store/fans-pc-cooling', category: 'Cooling' },
      { url: 'https://maximumhardware.store/power-supply', category: 'PSU' },
      { url: 'https://maximumhardware.store/cases', category: 'Case' },
      { url: 'https://maximumhardware.store/monitors', category: 'Monitor' },
      { url: 'https://maximumhardware.store/accessories', category: 'Peripherals' },
    ],
    pagesPerCategory: 1,
    max: 600,
    defaultCondition: 'new',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'laptopmasr',
    base: 'https://laptopmasr.com',
    pages: 2,
    max: 140,
    defaultCondition: 'used',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'top10-eg',
    base: 'https://top10-eg.com',
    pages: 2,
    max: 120,
    defaultCondition: 'used',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'olaps',
    base: 'https://olaps.net',
    pages: 2,
    max: 110,
    defaultCondition: 'used',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'digital-computer',
    base: 'https://digital.com.eg',
    pages: 2,
    max: 60,
    defaultCondition: 'used',
    errors: [],
  },
  {
    type: 'shopify',
    sourceId: 'dar-elcomputer',
    base: 'https://dar-elcomputer.com',
    pages: 2,
    max: 120,
    defaultCondition: 'used',
    defaultCity: 'Ismailia',
    errors: [],
  },
  {
    type: 'rigawy',
    sourceId: 'rigawy',
    max: 110,
    errors: [],
    pages: [
      { url: 'https://rigawy.com/en/listings' },
      { url: 'https://rigawy.com/en/listings?category=Spare%20Parts%20%26%20Scrap' },
      { url: 'https://rigawy.com/en/c/gpus' },
      { url: 'https://rigawy.com/en/c/cpus' },
      { url: 'https://rigawy.com/en/c/ram' },
      { url: 'https://rigawy.com/en/c/motherboards' },
      { url: 'https://rigawy.com/en/c/power-supplies' },
      { url: 'https://rigawy.com/en/c/cases' },
      { url: 'https://rigawy.com/en/c/cooling' },
      { url: 'https://rigawy.com/en/c/gaming-pcs' },
      { url: 'https://rigawy.com/en/c/monitor' },
      { url: 'https://rigawy.com/en/c/peripheral-parts' },
      { url: 'https://rigawy.com/en/c/bundles' },
    ],
  },
  {
    type: 'yojad',
    sourceId: 'yojad',
    max: 260,
    errors: [],
    pages: [
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/cairo', city: 'Cairo', category: 'Laptop' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/giza', city: 'Giza', category: 'Laptop' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/alexandria', city: 'Alexandria', category: 'Laptop' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/pc-parts/alexandria', city: 'Alexandria' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/computer-monitors/alexandria', city: 'Alexandria', category: 'Monitor' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/desktop-computers/alexandria', city: 'Alexandria', category: 'Prebuilt PC' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/accessories/alexandria', city: 'Alexandria', category: 'Peripherals' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/pc-parts/cairo', city: 'Cairo' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/computer-monitors/cairo', city: 'Cairo', category: 'Monitor' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/desktop-computers/cairo', city: 'Cairo', category: 'Prebuilt PC' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/accessories/cairo', city: 'Cairo', category: 'Peripherals' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/pc-parts/giza', city: 'Giza' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/computer-monitors/giza', city: 'Giza', category: 'Monitor' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/desktop-computers/giza', city: 'Giza', category: 'Prebuilt PC' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/accessories/giza', city: 'Giza', category: 'Peripherals' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/laptops', category: 'Laptop' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/laptops?page=2', category: 'Laptop' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/laptops?page=3', category: 'Laptop' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/desktop-computers', category: 'Prebuilt PC' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/desktop-computers?page=2', category: 'Prebuilt PC' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/pc-parts' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/pc-parts?page=2' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/computer-monitors', category: 'Monitor' },
      { url: 'https://www.yojad.com/ar-eg/computers-laptops/accessories', category: 'Peripherals' },
    ],
  },
  {
    type: 'woo',
    sourceId: 'hardwaremarket',
    base: 'https://hardwaremarket.net',
    pages: 3,
    max: 150,
    defaultCondition: 'new',
    defaultCity: 'Giza',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'tsb-eg',
    base: 'https://www.tsb-eg.com',
    pages: 2,
    max: 120,
    defaultCondition: 'new',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'hw-egypt',
    base: 'https://hw-egypt.com',
    pages: 2,
    max: 120,
    defaultCondition: 'new',
    defaultCity: 'Cairo',
    errors: [],
  },
  {
    type: 'woo',
    sourceId: 'gc-hardware',
    base: 'https://gc-hardware.net',
    pages: 2,
    max: 100,
    defaultCondition: 'new',
    defaultCity: 'Giza',
    errors: [],
  },
  {
    type: 'shopify',
    sourceId: 'ahw',
    base: 'https://ahw.store',
    pages: 2,
    max: 100,
    defaultCondition: 'new',
    defaultCity: '6th of October',
    errors: [],
  },
  {
    type: 'opensooq',
    sourceId: 'opensooq-eg',
    max: 700,
    errors: [],
    pages: [
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/computer-parts-and-components', city: 'Cairo' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/laptops', city: 'Cairo', category: 'Laptop' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/computers', city: 'Cairo', category: 'Prebuilt PC' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/gaming-pc', city: 'Cairo', category: 'Prebuilt PC' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/monitors', city: 'Cairo', category: 'Monitor' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/accessories', city: 'Cairo' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/keyboards', city: 'Cairo', category: 'Peripherals' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/external-hard-drives', city: 'Cairo' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/computer-parts-and-components', city: 'Giza' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/laptops', city: 'Giza', category: 'Laptop' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/computers', city: 'Giza', category: 'Prebuilt PC' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/computer-parts-and-components', city: 'Alexandria' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/laptops', city: 'Alexandria', category: 'Laptop' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/computers', city: 'Alexandria', category: 'Prebuilt PC' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/gaming-pc', city: 'Alexandria', category: 'Prebuilt PC' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/monitors', city: 'Alexandria', category: 'Monitor' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/accessories', city: 'Alexandria' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/keyboards', city: 'Alexandria', category: 'Peripherals' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/graphic-cards', city: 'Cairo', category: 'GPU' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/processors-cpu', city: 'Cairo', category: 'CPU' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/memory-ram', city: 'Cairo', category: 'RAM' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/motherboards', city: 'Cairo', category: 'Motherboard' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/hard-drives', city: 'Cairo', category: 'HDD' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/power-supplies', city: 'Cairo', category: 'PSU' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/fans-and-cooling', city: 'Cairo', category: 'Cooling' },
      { url: 'https://eg.opensooq.com/en/cairo/computers-and-laptops/cases-and-towers', city: 'Cairo', category: 'Case' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/graphic-cards', city: 'Alexandria', category: 'GPU' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/processors-cpu', city: 'Alexandria', category: 'CPU' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/memory-ram', city: 'Alexandria', category: 'RAM' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/motherboards', city: 'Alexandria', category: 'Motherboard' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/hard-drives', city: 'Alexandria', category: 'HDD' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/power-supplies', city: 'Alexandria', category: 'PSU' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/fans-and-cooling', city: 'Alexandria', category: 'Cooling' },
      { url: 'https://eg.opensooq.com/en/alexandria/computers-and-laptops/cases-and-towers', city: 'Alexandria', category: 'Case' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/graphic-cards', city: 'Giza', category: 'GPU' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/processors-cpu', city: 'Giza', category: 'CPU' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/memory-ram', city: 'Giza', category: 'RAM' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/motherboards', city: 'Giza', category: 'Motherboard' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/hard-drives', city: 'Giza', category: 'HDD' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/power-supplies', city: 'Giza', category: 'PSU' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/fans-and-cooling', city: 'Giza', category: 'Cooling' },
      { url: 'https://eg.opensooq.com/en/giza/computers-and-laptops/cases-and-towers', city: 'Giza', category: 'Case' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

async function main() {
  const previous = existsSync(catalogPath) ? JSON.parse(readFileSync(catalogPath, 'utf8')) : { listings: [] };
  const previousByUrl = new Map((previous.listings ?? []).map((listing) => [listing.url, listing]));
  const previousById = new Map((previous.listings ?? []).map((listing) => [listing.id, listing]));

  const metaSources = [];
  const collected = [];

  for (const feed of FEEDS) {
    const source = sourcesById.get(feed.sourceId);
    const started = Date.now();
    try {
      let raw;
      if (feed.type === 'woo') raw = await crawlWoo(feed);
      else if (feed.type === 'shopify') raw = await crawlShopify(feed);
      else if (feed.type === 'opencart') raw = await crawlOpenCart(feed);
      else if (feed.type === 'yojad') raw = await crawlYojad(feed);
      else if (feed.type === 'opensooq') raw = await crawlOpenSooq(feed);
      else if (feed.type === 'rigawy') raw = await crawlRigawy(feed);
      else raw = [];
      const normalized = raw.map(normalizeListing).filter(Boolean);
      const capped = [];
      const seen = new Set();
      for (const listing of normalized) {
        if (seen.has(listing.url)) continue;
        if (capped.length >= feed.max) break;
        seen.add(listing.url);
        capped.push(listing);
      }
      collected.push(...capped);
      metaSources.push({
        sourceId: feed.sourceId,
        name: source?.name ?? feed.sourceId,
        nameAr: source?.nameAr ?? feed.sourceId,
        status: feed.errors.length > 0 ? 'partial' : 'ok',
        listings: capped.length,
        inStock: capped.filter((listing) => listing.availability === 'in-stock').length,
        outOfStock: capped.filter((listing) => listing.availability === 'out-of-stock').length,
        error: feed.errors.length > 0 ? feed.errors.slice(0, 2).join(' | ') : undefined,
        durationMs: Date.now() - started,
      });
      console.log(`[ok] ${feed.sourceId}: ${capped.length}/${normalized.length} listings (${Date.now() - started}ms)`);
    } catch (error) {
      metaSources.push({
        sourceId: feed.sourceId,
        name: source?.name ?? feed.sourceId,
        nameAr: source?.nameAr ?? feed.sourceId,
        status: 'failed',
        listings: 0,
        inStock: 0,
        outOfStock: 0,
        error: error.message,
        durationMs: Date.now() - started,
      });
      console.error(`[fail] ${feed.sourceId}: ${error.message}`);
    }
  }

  const google = await crawlGoogle();
  if (google.listings.length > 0) {
    const normalizedGoogle = google.listings.map(normalizeListing).filter(Boolean);
    const seen = new Set(collected.map((listing) => listing.url));
    const unique = normalizedGoogle.filter((listing) => (seen.has(listing.url) ? false : (seen.add(listing.url), true))).slice(0, 120);
    collected.push(...unique);
    metaSources.push({
      sourceId: 'google-discovery',
      name: 'Google Search',
      nameAr: 'بحث جوجل',
      status: google.errors.length > 0 ? 'partial' : 'ok',
      listings: unique.length,
      inStock: unique.filter((listing) => listing.availability === 'in-stock').length,
      outOfStock: unique.filter((listing) => listing.availability === 'out-of-stock').length,
      error: google.errors.length > 0 ? google.errors[0] : undefined,
    });
    console.log(`[ok] google-discovery: ${unique.length} listings`);
  } else if (google.errors.length > 0) {
    console.log(`[skip] google-discovery: ${google.errors[0]}`);
  }

  // Global dedupe by normalized URL, preferring the record with a price/image.
  const byUrl = new Map();
  for (const listing of collected) {
    const existing = byUrl.get(listing.url);
    if (!existing) {
      byUrl.set(listing.url, listing);
      continue;
    }
    const existingScore = (existing.priceEgp ? 2 : 0) + (existing.imageUrl ? 1 : 0);
    const nextScore = (listing.priceEgp ? 2 : 0) + (listing.imageUrl ? 1 : 0);
    if (nextScore > existingScore) byUrl.set(listing.url, listing);
  }

  const now = new Date().toISOString();
  const listings = [...byUrl.values()]
    .map((listing) => {
      const previousListing = previousByUrl.get(listing.url) ?? previousById.get(listing.id);
      const priceChanged = previousListing?.priceEgp !== undefined && previousListing?.priceEgp !== null && listing.priceEgp !== null && previousListing.priceEgp !== listing.priceEgp;
      const availabilityChanged = previousListing?.availability && previousListing.availability !== listing.availability;
      const firstSeen = previousListing?.firstSeen ?? now;
      const lastSeen = priceChanged || availabilityChanged || !previousListing ? now : previousListing.lastSeen ?? now;
      return {
        ...listing,
        id: previousListing?.id ?? listing.id,
        firstSeen,
        lastSeen,
        lastChecked: now,
        previousPriceEgp: priceChanged ? previousListing.priceEgp : previousListing?.previousPriceEgp ?? null,
        priceChangedAt: priceChanged ? now : previousListing?.priceChangedAt ?? null,
        isNew: !previousListing,
        isLive: true,
      };
    })
    .sort((a, b) => {
      const priorityA = sourcesById.get(a.sourceId)?.priority ?? 0;
      const priorityB = sourcesById.get(b.sourceId)?.priority ?? 0;
      if (priorityB !== priorityA) return priorityB - priorityA;
      if (a.condition === 'used' && b.condition !== 'used') return -1;
      if (b.condition === 'used' && a.condition !== 'used') return 1;
      return (a.priceEgp ?? Number.POSITIVE_INFINITY) - (b.priceEgp ?? Number.POSITIVE_INFINITY);
    });

  const previousUrls = new Set((previous.listings ?? []).map((listing) => listing.url));
  const currentUrls = new Set(listings.map((listing) => listing.url));
  const removedThisRun = [...previousUrls].filter((url) => !currentUrls.has(url)).length;

  // Never let a transient network failure wipe a healthy catalog. The workflow
  // fails instead, and the previously committed snapshot stays live.
  const previousTotal = (previous.listings ?? []).length;
  if (listings.length < 25 || (previousTotal >= 100 && listings.length < previousTotal * 0.5)) {
    throw new Error(
      `Refusing to write a collapsed catalog: ${listings.length} listings (previous snapshot had ${previousTotal}).`,
    );
  }
  const priceChanges = listings.filter((listing) => listing.previousPriceEgp !== null && listing.previousPriceEgp !== undefined).length;
  const newThisRun = listings.filter((listing) => listing.isNew).length;

  const meta = {
    version: 1,
    generatedAt: now,
    total: listings.length,
    inStock: listings.filter((listing) => listing.availability === 'in-stock').length,
    outOfStock: listings.filter((listing) => listing.availability === 'out-of-stock').length,
    used: listings.filter((listing) => listing.condition === 'used').length,
    new: listings.filter((listing) => listing.condition === 'new').length,
    openBox: listings.filter((listing) => listing.condition === 'open-box').length,
    newThisRun,
    removedThisRun,
    priceChanges,
    googleEnabled: google.listings.length > 0,
    sources: metaSources,
    categories: Object.fromEntries(
      CATEGORIES.map((category) => [category, listings.filter((listing) => listing.category === category).length]),
    ),
  };

  mkdirSync(dirname(catalogPath), { recursive: true });
  writeFileSync(catalogPath, `${JSON.stringify({ meta, listings }, null, 2)}\n`, 'utf8');

  console.log('');
  console.log('Catalog written:', catalogPath);
  console.log(`Total: ${meta.total} | used: ${meta.used} | new: ${meta.new} | open-box: ${meta.openBox}`);
  console.log(`Stock: ${meta.inStock} in-stock / ${meta.outOfStock} out-of-stock`);
  console.log(`New this run: ${meta.newThisRun} | removed: ${meta.removedThisRun} | price changes: ${meta.priceChanges}`);
  console.log('By category:', JSON.stringify(meta.categories));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
