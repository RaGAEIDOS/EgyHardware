import Link from 'next/link';
import type { Dictionary, Lang } from '@/lib/i18n/config';
import type { ProductGroupSummary } from '@/lib/market/types';
import { formatPrice } from '@/lib/format';
import { CATEGORY_LABELS } from '@/lib/categories';
import { CategoryIcon, StoreIcon } from './icons';
import { ExternalImage } from './external-image';

export function ProductCard({ product, dict, lang }: { product: ProductGroupSummary; dict: Dictionary; lang: Lang }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="card-rise group flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card/85 backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:border-primary/45 hover:bg-card hover:shadow-2xl hover:shadow-primary/10"
    >
      <div className="product-stage relative flex h-40 items-center justify-center overflow-hidden border-b border-border/60">
        <ExternalImage
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-105"
          fallback={<CategoryIcon category={product.category} className="h-10 w-10 text-slate-400/70" />}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-primary/0 via-primary/12 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
        <span className="absolute start-2.5 top-2.5 rounded-full border border-black/5 bg-white/85 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 shadow-sm backdrop-blur">
          {lang === 'ar' ? CATEGORY_LABELS[product.category]?.ar : CATEGORY_LABELS[product.category]?.en}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-5 text-foreground group-hover:text-primary">
          {product.name}
        </h3>
        <p className="text-gradient-brand mt-2 text-lg font-extrabold tabular-nums tracking-tight">
          {formatPrice(product.minPriceEgp, lang)}
          <span className="ms-1 text-[11px] font-medium text-muted-foreground">/ {dict.product.lowest}</span>
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
          {product.newMinPriceEgp !== null ? (
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
              {dict.conditions.new}: {formatPrice(product.newMinPriceEgp, lang)}
            </span>
          ) : null}
          {product.usedMinPriceEgp !== null ? (
            <span className="rounded-full bg-sky-500/10 px-2 py-0.5 font-semibold text-sky-700 dark:text-sky-400">
              {dict.conditions.used}: {formatPrice(product.usedMinPriceEgp, lang)}
            </span>
          ) : null}
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
          <span className="font-semibold text-primary">
            {product.offers} {dict.product.offers}
          </span>
          <span className="inline-flex items-center gap-1">
            <StoreIcon className="h-3.5 w-3.5" />
            {product.sources.length} {dict.product.sources}
          </span>
        </div>
      </div>
    </Link>
  );
}
