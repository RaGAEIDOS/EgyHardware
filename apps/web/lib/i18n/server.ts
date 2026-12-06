import { cookies } from 'next/headers';
import {
  DEFAULT_LANG,
  LANG_COOKIE,
  dictionaries,
  isLang,
  type Dictionary,
  type Lang,
} from './config';

/** Read the visitor's language from the cookie set by the language toggle. */
export function getServerLang(): Lang {
  const value = cookies().get(LANG_COOKIE)?.value;
  return isLang(value) ? value : DEFAULT_LANG;
}

export function getDictionary(lang: Lang = getServerLang()): Dictionary {
  return dictionaries[lang];
}
