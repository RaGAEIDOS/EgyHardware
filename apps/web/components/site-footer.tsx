import Link from 'next/link';
import type { Dictionary, Lang } from '@/lib/i18n/config';
import { getCatalogMeta } from '@/lib/market/repository';
import { CATEGORY_LABELS } from '@/lib/categories';
import { LiveVisitors } from './live-visitors';
import { LogoIcon } from './icons';

const FOOTER_CATEGORIES = ['CPU', 'GPU', 'RAM', 'Motherboard', 'Laptop', 'Monitor'] as const;

const CATEGORY_SLUGS: Record<string, string> = {
  CPU: 'cpu',
  GPU: 'gpu',
  RAM: 'ram',
  Motherboard: 'motherboard',
  Laptop: 'laptop',
  Monitor: 'monitor',
};

export function SiteFooter({ dict, lang }: { dict: Dictionary; lang: Lang }) {
  const meta = getCatalogMeta();
  const updated = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(meta.generatedAt));
  const explore = [
    { href: '/results', label: dict.nav.search },
    { href: '/used', label: dict.footer.used },
    { href: '/builder', label: dict.footer.builder },
    { href: '/sources', label: dict.footer.sources },
    { href: '/categories', label: dict.footer.categories },
  ];

  return (
    <footer className="relative mt-20 border-t border-border/70 bg-card/40 backdrop-blur-xl">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
      />
      <div className="container-page py-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-400 text-primary-foreground">
                <LogoIcon className="h-5 w-5" />
              </span>
              <span className="text-lg font-extrabold tracking-tight" dir="ltr">
                Egy<span className="text-primary">Hardware</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">{dict.footer.about}</p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
              {dict.footer.dataNote}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{dict.footer.explore}</h2>
            <span aria-hidden="true" className="mt-2 block h-px w-10 bg-gradient-to-r from-primary to-transparent" />
            <ul className="mt-4 space-y-2.5 text-sm">
              {explore.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="link-muted inline-flex items-center gap-1.5 transition-colors hover:text-primary">
                    <span aria-hidden="true" className="h-1 w-1 rounded-full bg-primary/70" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{dict.footer.categories}</h2>
            <span aria-hidden="true" className="mt-2 block h-px w-10 bg-gradient-to-r from-primary to-transparent" />
            <ul className="mt-4 space-y-2.5 text-sm">
              {FOOTER_CATEGORIES.map((category) => (
                <li key={category}>
                  <Link href={`/category/${CATEGORY_SLUGS[category]}`} className="link-muted">
                    {lang === 'ar' ? CATEGORY_LABELS[category].ar : CATEGORY_LABELS[category].en}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{dict.footer.data}</h2>
            <span aria-hidden="true" className="mt-2 block h-px w-10 bg-gradient-to-r from-primary to-transparent" />
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">{dict.home.stats.listings}</dt>
                <dd className="text-gradient-brand mt-0.5 text-xl font-extrabold tabular-nums">{meta.total.toLocaleString('en-US')}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{dict.results.sourcesCount}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">{meta.sources.length}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{dict.home.stats.updated}</dt>
                <dd className="mt-0.5 text-xs text-foreground/80">{updated}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{dict.presence.online}</dt>
                <dd className="mt-0.5 text-xl font-bold tabular-nums">
                  <LiveVisitors variant="bare" />
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-6 text-amber-800 dark:text-amber-300">
          {dict.footer.disclaimer}
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} EgyHardware — {dict.footer.rights}</p>
          <nav className="flex flex-wrap items-center gap-4" aria-label={dict.footer.data}>
            <Link href="/privacy" className="link-muted">
              {dict.footer.privacy}
            </Link>
            <Link href="/terms" className="link-muted">
              {dict.footer.terms}
            </Link>
            <a
              href="https://github.com/RaGAEIDOS/EgyHardware"
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="link-muted"
            >
              GitHub
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
