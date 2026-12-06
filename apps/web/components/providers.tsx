'use client';

import type { ReactNode } from 'react';
import { ThemeProvider } from './theme-provider';
import { I18nProvider } from '@/lib/i18n';
import type { Lang } from '@/lib/i18n/config';

export function Providers({ children, initialLang }: { children: ReactNode; initialLang: Lang }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <I18nProvider initialLang={initialLang}>{children}</I18nProvider>
    </ThemeProvider>
  );
}
