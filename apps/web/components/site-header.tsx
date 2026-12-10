'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { SearchBar } from './search-bar';
import { LiveVisitors } from './live-visitors';
import { ThemeToggle } from './theme-provider';
import {
  CloseIcon,
  GlobeIcon,
  LogoIcon,
  MenuIcon,
  SearchIcon,
  SparkIcon,
} from './icons';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', key: 'nav.home' },
  { href: '/used', key: 'nav.used' },
  { href: '/builder', key: 'nav.builder' },
  { href: '/sources', key: 'nav.sources' },
  { href: '/results?sort=bestDeal', key: 'nav.deals' },
] as const;

export function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) => {
    const base = href.split('?')[0];
    if (base === '/') return pathname === '/';
    return pathname === base || pathname.startsWith(`${base}/`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/70 backdrop-blur-2xl supports-[backdrop-filter]:bg-background/60">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/45 to-transparent"
      />
      <div className="container-page flex h-16 items-center gap-3">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5">
          <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-400 text-primary-foreground shadow-lg shadow-primary/25">
            <LogoIcon className="h-5.5 w-5.5" width={22} height={22} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[17px] font-extrabold leading-tight tracking-tight" dir="ltr">
              Egy<span className="text-primary">Hardware</span>
            </span>
            <span className="hidden truncate text-[11px] text-muted-foreground sm:block">{t('header.tagline')}</span>
          </span>
        </Link>

        <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label={t('header.menu')}>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'rounded-full px-3.5 py-2 text-sm font-medium transition-all duration-200',
                isActive(item.href)
                  ? 'bg-primary/10 text-primary ring-1 ring-inset ring-primary/25'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
              )}
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-1.5">
          <LiveVisitors className="hidden xl:inline-flex" />
          <div className="hidden w-56 md:block xl:w-64">
            <SearchBar compact placeholder={t('header.searchAria')} />
          </div>
          <Link
            href="/results"
            aria-label={t('nav.search')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-background/60 text-muted-foreground transition-colors hover:text-foreground md:hidden"
          >
            <SearchIcon className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            aria-label={t('header.language')}
            title={t('header.language')}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border/80 bg-background/60 px-2.5 text-xs font-bold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <GlobeIcon className="h-4 w-4" />
            <span className="hidden min-[380px]:inline">{t('header.languageShort')}</span>
          </button>
          <ThemeToggle label={t('header.theme')} />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={open ? t('header.closeMenu') : t('header.openMenu')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-background/60 text-muted-foreground transition-colors hover:text-foreground lg:hidden"
          >
            {open ? <CloseIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-border/70 bg-background/95 lg:hidden">
          <div className="container-page space-y-4 py-4">
            <SearchBar compact placeholder={t('home.searchPlaceholder')} />
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                    isActive(item.href)
                      ? 'bg-primary/10 text-primary ring-1 ring-inset ring-primary/25'
                      : 'text-muted-foreground hover:bg-muted',
                  )}
                >
                  {t(item.key)}
                </Link>
              ))}
              <Link
                href="/categories"
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
              >
                {t('nav.categories')}
              </Link>
            </div>
            <Link
              href="/builder"
              className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              <SparkIcon className="h-4 w-4" />
              {t('home.builderCta')}
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
