import ar, { type Dictionary } from './ar';
import en from './en';

export type Lang = 'ar' | 'en';
export type { Dictionary };

export const LANG_COOKIE = 'egyhardware-lang';
export const DEFAULT_LANG: Lang = 'ar';

export const dictionaries: Record<Lang, Dictionary> = { ar, en };

export const LANG_LABELS: Record<Lang, string> = {
  ar: 'العربية',
  en: 'English',
};

export function isLang(value: string | null | undefined): value is Lang {
  return value === 'ar' || value === 'en';
}

export function dirFor(lang: Lang): 'rtl' | 'ltr' {
  return lang === 'ar' ? 'rtl' : 'ltr';
}

/** Resolve a dot-separated key such as `results.sort.cheapest`. */
export function resolveKey(dict: Dictionary, key: string): string {
  const parts = key.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (typeof current !== 'object' || current === null) return key;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : key;
}
