import type { CategoryKey } from '@/lib/categories';
import type { MarketListing } from '@/lib/market/types';
import { getAllListings } from '@/lib/market/repository';
import { cleanTitle, normalizeForSearch } from '@/lib/market/normalize';
import {
  inferCaseSupport,
  inferCoolerSockets,
  inferCpuPower,
  inferCpuSocket,
  inferGpuPower,
  inferMotherboardFormFactor,
  inferMotherboardRam,
  inferMotherboardSocket,
  inferPsuWattage,
  inferRamType,
} from './compatibility';
import {
  BUILDER_SLOTS,
  SLOT_META,
  type BuildPart,
  type BuilderOptions,
  type BuilderSlot,
} from './types';

const MAX_OPTIONS_PER_SLOT = 90;

function normalizeText(value: string): string {
  return value.replace(/[®™©]/g, ' ').toUpperCase();
}

function inferCapacityGb(listing: { title: string; capacityGb?: number | null }): number | null {
  if (listing.capacityGb && listing.capacityGb > 0) return listing.capacityGb;
  const text = normalizeText(listing.title);
  const kit = text.match(/(\d+)\s*[X×*]\s*(\d+)\s*(?:GB|G|GO|جيجا)/);
  if (kit) return Number.parseInt(kit[1], 10) * Number.parseInt(kit[2], 10);
  const kitReverse = text.match(/(\d+)\s*(?:GB|G|GO|جيجا)\s*[X×*]\s*(\d+)/);
  if (kitReverse) return Number.parseInt(kitReverse[1], 10) * Number.parseInt(kitReverse[2], 10);
  const tera = text.match(/(\d+(?:[.,]\d+)?)\s*(?:TB|TO|TERA|تيرا)/);
  if (tera) return Math.round(Number.parseFloat(tera[1].replace(',', '.')) * 1024);
  const single = text.match(/(\d+)\s*(?:GB|G\b|GO\b|GIGA|جيجا)/);
  if (single) return Number.parseInt(single[1], 10);
  return null;
}

function basePart(listing: MarketListing, slot: BuilderSlot): BuildPart {
  return {
    id: listing.id,
    slot,
    name: cleanTitle(listing.title),
    title: listing.title,
    category: listing.category as CategoryKey,
    brand: listing.brand,
    model: listing.model,
    priceEgp: listing.priceEgp as number,
    condition: listing.condition,
    sourceName: listing.sourceName,
    sourceNameAr: listing.sourceNameAr,
    city: listing.city,
    imageUrl: listing.imageUrl,
    url: listing.url,
    lastSeen: listing.lastSeen,
    specs: listing.specs,
    socket: listing.socket,
    ramType: listing.ramType,
    wattage: listing.wattage,
    formFactor: listing.formFactor,
    capacityGb: listing.capacityGb,
    supportedSockets: [],
    supportedFormFactors: [],
    powerDraw: null,
  };
}

function withSpecs(part: BuildPart): BuildPart {
  const next: BuildPart = { ...part };

  if (part.slot === 'cpu') {
    next.socket = inferCpuSocket(next);
    next.powerDraw = inferCpuPower(next);
  } else if (part.slot === 'motherboard') {
    next.socket = inferMotherboardSocket(next);
    next.ramType = inferMotherboardRam(next);
    next.formFactor = inferMotherboardFormFactor(next);
  } else if (part.slot === 'ram') {
    next.ramType = inferRamType(next);
    next.capacityGb = part.capacityGb ?? inferCapacityGb(part);
  } else if (part.slot === 'psu') {
    next.wattage = inferPsuWattage(next);
  } else if (part.slot === 'case') {
    next.supportedFormFactors = inferCaseSupport(next);
  } else if (part.slot === 'cooling') {
    next.supportedSockets = inferCoolerSockets(next);
  } else if (part.slot === 'gpu') {
    next.powerDraw = inferGpuPower(next);
  } else if (part.slot === 'ssd' || part.slot === 'hdd') {
    next.capacityGb = part.capacityGb ?? inferCapacityGb(part);
  }

  return next;
}

function isLikelyPart(part: BuildPart): boolean {
  const text = normalizeText(`${part.title} ${part.specs ?? ''}`);

  if (part.slot === 'cpu') {
    if (/(LAPTOP|NOTEBOOK|لابتوب|لاب\s|NUC|MINI\s*PC|DESKTOP\s*PC|PC\s*DESKTOP|كيسة|كيسه|باندل|BUNDLE|MOTHERBOARD|COOLER|AIO|LIQUID|HP\s*COMPAQ|ELITE\s*\d|OPTIPLEX|PRODESK|THINKCENTRE|PRECISION)/.test(text)) {
      return false;
    }
    if (/\bI[3579][-\s]?\d{3,5}(?:QM|HQ|HK|H|U|M)\b/.test(text)) return false;
    if (/(RTX|GTX|GEFORCE|RADEON)\s*\d/.test(text)) return false;
    if (!/(RYZEN|CORE\s*I[3579]|CORE\s*ULTRA|PROCESSOR|CPU|معالج|ATHLON|FX[-\s]?\d{4})/.test(text)) return false;
    return Boolean(part.socket) && /(RYZEN|CORE\s*I[3579]|CORE\s*ULTRA|FX[-\s]?\d{4})/.test(text);
  }

  if (part.slot === 'motherboard') {
    if (/(LAPTOP|NOTEBOOK|لابتوب|لاب\s|DESKTOP\s*PC|PC\s*DESKTOP|كيسة|كيسه|جهاز|باندل|BUNDLE|NUC|MINI\s*PC|OPTIPLEX|PRECISION)/.test(text)) {
      return false;
    }
    return Boolean(part.socket);
  }

  if (part.slot === 'ram') {
    if (/(LAPTOP|NOTEBOOK|لابتوب|لاب\s|SODIMM|SO-DIMM|PC3L|باندل|BUNDLE|OPTIPLEX|PRODESK|ELITEDESK|THINKCENTRE)/.test(text)) {
      return false;
    }
    if (!part.ramType || !/DDR[345]/.test(part.ramType)) return false;
    return Boolean(part.capacityGb && part.capacityGb > 0);
  }

  if (part.slot === 'gpu') {
    if (/(LAPTOP|NOTEBOOK|لابتوب|لاب\s|ZEPHYRUS|LOQ|VICTUS|NITRO|PREDATOR|TUF\s*GAMING\s*F\d|ROG\s*STRIX\s*G\d|THINKPAD|IDEAPAD|PAVILION|MACBOOK|\bG1[456]\b|DELL\s*7\d{3})/.test(text)) {
      return false;
    }
    if (/(PC\s*DESKTOP|DESKTOP\s*PC|كيسة|كيسه|جهاز|باندل|BUNDLE|HP\s*Z\d|OPTIPLEX|PRECISION|ELITEDESK|PRODESK|PC\s*CASE|CASE\s*WITH)/.test(text)) {
      return false;
    }
    if (/\bI[3579][-\s]?\d{3,5}\b/.test(text) || /\bRYZEN\s*[3579]\s*\d{4}\b/.test(text)) return false;
    if (!/(RTX|GTX|RADEON|GEFORCE|QUADRO|GRAPHICS\s*CARD|كارت\s*شاشة|كرت\s*شاشة|RX\s?\d{3,4}|GT\s?\d{3})/.test(text)) {
      return false;
    }
    return true;
  }

  if (part.slot === 'psu') {
    if (/(CASE|كيس|كيسه|CHARGER|CHARGING|BABYLISS|ANKER|ADAPTER|LAPTOP|لاب|MONITOR|شاشة|WITHOUT\s*PSU|بدون\s*باور|\+\s*PSU|CRYSTAL\s*STORM|MASTER\s*X|HERO\s*II|AQUARIUS)/.test(text)) {
      return false;
    }
    const psuWords = /(PSU|POWER\s*SUPPLY|POWERSUPPLY|باور|مزود\s*طاقة)/.test(text);
    const psuSeries = /(SEASONIC|FSP|XPG\s*CORE|LIAN\s*LI\s*EDGE|DARKFLASH\s+(GS|VMT)|SILVERSTONE\s*ATTIS|GIGABYTE\s+P\d{3}|COOLER\s*MASTER.*\d{3}\s*W|XIGMATEK\s+(THOR|ODIN)|VITA\s*BD)/.test(text);
    const wattPlusCert = /\b\d{3,4}\s*W\b/.test(text) && /80\s*\+|BRONZE|GOLD|PLATINUM|TITANIUM/.test(text);
    return Boolean(part.wattage && part.wattage >= 200) && (psuWords || psuSeries || wattPlusCert);
  }

  if (part.slot === 'case') {
    if (/(WATCH|SMART\s*WATCH|MONITOR|DISPLAY|شاشة|شاشه|LAPTOP|لاب|DESKTOP\s*PC|PC\s*DESKTOP|FULL\s*PC|باندل|BUNDLE|جهاز)/.test(text)) {
      return false;
    }
    if (/\bI[3579]\b|\bI[3579][-\s]?\d{3,5}\b|\bRYZEN\s*[3579]/.test(text)) return false;
    if (/(RTX|GTX|RADEON|GEFORCE)\s*\d/.test(text)) return false;
    if (/\b(?:RAM|SSD|HDD)\b|رام|هارد/.test(text)) return false;
    // Require a real case signal: Arabic "كيسة" is usually a complete used PC.
    return /(\bCASE\b|CHASSIS|TOWER|CRYSTAL\s*STORM|O11|MASTERFRAME|FLUX|CARAXES|VELOX|ATHENA|DK100|L285|DY470)/.test(text);
  }

  if (part.slot === 'cooling') {
    const excluded = /(MONITOR|DISPLAY|OLED|شاشة|شاشه|LAPTOP|لاب|CASE\s*FANS?|3-PACK|FAN\s*KIT|REVERSE\s*BLADE|STANDARD\s*BLADE)/.test(text);
    if (excluded) return false;
    // Keep CPU coolers only; case-fan packs are not builder components.
    return /(CPU\s*COOLER|CPU\s*FAN|AIR\s*COOL|TOWER\s*COOL|HEATSINK|AIO|LIQUID\s*(?:COOL|FREEZER)|ASSASSIN|PEERLESS|ICE400|HYPER\s*212|AK\d{3}|NH-?D15|DARK\s*ROCK|GAMMAXX|MASTERAIR|GALAHAD|KRAKEN|ML\d{3}|LS\d{3}|LT\d{3}|FROZEN\s+(?:NOTTE|MAGIC|WARP))/.test(text);
  }

  if (part.slot === 'ssd' || part.slot === 'hdd') {
    if (/(EXTERNAL|PORTABLE|ENCLOSURE|DOCK|CADDY|EXPANSION|USB|خارجي|خارجى|محمول)/.test(text)) return false;
    return part.capacityGb !== null && part.capacityGb >= 120;
  }

  if (part.slot === 'monitor') {
    if (/(LAPTOP|لاب|كيسة|كيسه|جهاز|PC\s*CASE)/.test(text)) return false;
    return true;
  }

  return true;
}

function modelIdentity(part: BuildPart): string {
  return normalizeForSearch([part.brand, part.model].filter(Boolean).join(' '));
}

function dedupeKey(part: BuildPart): string {
  const title = normalizeForSearch(part.title);
  const identity = modelIdentity(part);
  if (part.slot === 'cpu' || part.slot === 'gpu') {
    return identity || title;
  }
  if (part.slot === 'ram') {
    return identity
      ? `ram-${part.ramType ?? '?'}-${identity}`
      : `ram-${part.ramType ?? '?'}-${part.capacityGb ?? '?'}-${title}`;
  }
  if (part.slot === 'ssd' || part.slot === 'hdd') {
    return identity ? `${part.slot}-${identity}` : `${part.slot}-${part.capacityGb ?? '?'}-${title}`;
  }
  if (part.slot === 'psu') {
    return `psu-${part.wattage ?? '?'}-${identity || title}`;
  }
  return title;
}

function buildSlotOptions(slot: BuilderSlot, listings: MarketListing[]): BuildPart[] {
  const category = SLOT_META[slot].category;
  const seen = new Map<string, BuildPart>();

  for (const listing of listings) {
    if (listing.category !== category) continue;
    if (listing.availability !== 'in-stock') continue;
    if (listing.priceEgp === null || listing.priceEgp <= 0) continue;

    const part = withSpecs(basePart(listing, slot));
    if (!isLikelyPart(part)) continue;

    const key = dedupeKey(part);
    const current = seen.get(key);
    if (!current || part.priceEgp < current.priceEgp) {
      seen.set(key, part);
    }
  }

  return [...seen.values()]
    .sort((a, b) => a.priceEgp - b.priceEgp || a.name.localeCompare(b.name))
    .slice(0, MAX_OPTIONS_PER_SLOT);
}

let optionsCache: BuilderOptions | null = null;

/** All in-stock, priced, builder-relevant parts from the committed catalog. */
export function getBuilderOptions(): BuilderOptions {
  if (optionsCache) return optionsCache;
  const listings = getAllListings();
  const options = Object.fromEntries(
    BUILDER_SLOTS.map((slot) => [slot, buildSlotOptions(slot, listings)]),
  ) as BuilderOptions;
  optionsCache = options;
  return options;
}

export function findSelectionByIds(options: BuilderOptions, ids: string[]): Partial<Record<BuilderSlot, BuildPart>> {
  const wanted = new Set(ids.filter(Boolean));
  const selection: Partial<Record<BuilderSlot, BuildPart>> = {};
  if (wanted.size === 0) return selection;
  for (const slot of BUILDER_SLOTS) {
    for (const part of options[slot]) {
      if (wanted.has(part.id) && !selection[slot]) {
        selection[slot] = part;
        break;
      }
    }
  }
  return selection;
}

export function parseBuildIds(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(/[.\-_,]/)
    .map((entry) => entry.trim())
    .filter((entry) => /^[a-z0-9]{4,16}$/i.test(entry));
}
