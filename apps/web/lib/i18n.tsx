'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import ar from './i18n/ar';
import en from './i18n/en';
import type { Dictionary } from './i18n/ar';

export type Lang = 'ar' | 'en';
export type { Dictionary };

const dictionaries: Record<Lang, Dictionary> = { ar, en };

const LanguageContext = createContext<{
  lang: Lang;
  setLang: (lang: Lang) => void;
  dir: 'rtl' | 'ltr';
  t: (key: string) => string;
}>({
  lang: 'ar',
  setLang: () => undefined,
  dir: 'rtl',
  t: (key: string) => key,
});

function resolve(dict: Dictionary, key: string): string {
  const parts = key.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (typeof current !== 'object' || current === null) return key;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : key;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ar');

  const setLang = (next: Lang) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('egyhardware-lang', next);
    }
  };

  const value = {
    lang,
    setLang,
    dir: (lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    t: (key: string) => resolve(dictionaries[lang], key),
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18nContext() {
  return useContext(LanguageContext);
}

export function useI18n() {
  return useI18nContext();
}
