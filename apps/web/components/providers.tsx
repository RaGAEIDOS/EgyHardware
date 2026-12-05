'use client';

import type { ReactNode } from 'react';
import { ThemeProvider, ThemeToggle } from './theme-provider';
import { I18nProvider } from '@/lib/i18n';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <I18nProvider>
        {children}
        <div className="fixed bottom-0 left-0 z-50 flex justify-end p-3">
          <ThemeToggle />
        </div>
      </I18nProvider>
    </ThemeProvider>
  );
}
