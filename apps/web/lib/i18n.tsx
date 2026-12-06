'use client';

import { createContext, useContext, useMemo, useState, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_LANG,
  LANG_COOKIE,
  dictionaries,
  dirFor,
  resolveKey,
  type Dictionary,
  type Lang,
} from './i18n/config';

const LanguageContext = createContext<{
  lang: Lang;
  setLang: (lang: Lang) => void;
  dir: 'rtl' | 'ltr';
  t: (key: string) => string;
}>({
  lang: DEFAULT_LANG,
  setLang: () => undefined,
  dir: 'rtl',
  t: (key: string) => key,
});

export function I18nProvider({ children, initialLang = DEFAULT_LANG }: { children: ReactNode; initialLang?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [, startTransition] = useTransition();
  const router = useRouter();

  const setLang = (next: Lang) => {
    setLangState(next);
    if (typeof document !== 'undefined') {
      document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = next;
      document.documentElement.dir = dirFor(next);
      try {
        window.localStorage.setItem(LANG_COOKIE, next);
      } catch {
        // localStorage can be unavailable in private mode; the cookie still works.
      }
    }
    // Re-render server components (header, page copy, metadata) with the new cookie.
    startTransition(() => router.refresh());
  };

  const value = useMemo(
    () => ({
      lang,
      setLang,
      dir: dirFor(lang),
      t: (key: string) => resolveKey(dictionaries[lang], key),
    }),
    [lang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18nContext() {
  return useContext(LanguageContext);
}

export function useI18n() {
  return useI18nContext();
}

export type { Dictionary, Lang };
