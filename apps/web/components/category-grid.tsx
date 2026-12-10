import Link from 'next/link';
import type { Lang } from '@/lib/i18n/config';
import { CATEGORIES, CATEGORY_LABELS } from '@/lib/categories';
import {
  categorySlug,
  getCatalogMeta,
  getCategoryStats,
} from '@/lib/market/repository';
import { CategoryIcon, ChevronLeftIcon } from './icons';

export function CategoryGrid({ lang }: { lang: Lang }) {
  const meta = getCatalogMeta();
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {CATEGORIES.map((category) => {
        const count = meta.categories[category] ?? getCategoryStats(category).total;
        return (
          <Link
            key={category}
            href={`/category/${categorySlug(category)}`}
            className="card-rise group relative flex items-center gap-3 overflow-hidden rounded-xl border border-border/80 bg-card/75 p-3.5 backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:border-primary/45 hover:bg-card hover:shadow-xl hover:shadow-primary/10"
          >
            <span className="pointer-events-none absolute -end-5 -top-6 h-16 w-16 rounded-full bg-primary/8 transition-transform duration-300 group-hover:scale-[1.6]" />
            <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary ring-1 ring-primary/20 transition-all duration-300 group-hover:from-primary group-hover:to-emerald-500 group-hover:text-primary-foreground group-hover:shadow-lg group-hover:shadow-primary/25">
              <CategoryIcon category={category} className="h-5 w-5" />
            </span>
            <span className="relative min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-foreground">
                {lang === 'ar' ? CATEGORY_LABELS[category].ar : CATEGORY_LABELS[category].en}
              </span>
              <span className="block text-[11px] font-semibold tabular-nums text-muted-foreground">
                {count.toLocaleString('en-US')}
              </span>
            </span>
            <span className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border/70 bg-background/60 text-muted-foreground opacity-0 transition-all duration-300 group-hover:border-primary/40 group-hover:text-primary group-hover:opacity-100 rtl:rotate-180">
              <ChevronLeftIcon className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
