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
            className="group relative flex items-center gap-3 overflow-hidden rounded-xl border border-border/80 bg-card p-3.5 transition-all hover:border-primary/40 hover:bg-accent/40"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <CategoryIcon category={category} className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-foreground">
                {lang === 'ar' ? CATEGORY_LABELS[category].ar : CATEGORY_LABELS[category].en}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                {count.toLocaleString('en-US')}
              </span>
            </span>
            <ChevronLeftIcon className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 rtl:rotate-180" />
          </Link>
        );
      })}
    </div>
  );
}
