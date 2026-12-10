'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { CATEGORY_LABELS } from '@/lib/categories';
import { formatPrice, timeAgo } from '@/lib/format';
import { formatCity } from '@/lib/market/cities';
import type { MarketListing } from '@/lib/market/types';
import type { DealLabel } from '@/lib/deal';
import { cn } from '@/lib/utils';
import { AlertIcon, CategoryIcon, ClockIcon, ExternalLinkIcon, MapPinIcon, TagIcon } from './icons';

interface ListingCardProps {
  listing: MarketListing;
  dealLabel?: DealLabel | null;
  peerCount?: number;
  productHref?: string | null;
}

const CONDITION_STYLES: Record<string, string> = {
  new: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  used: 'border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300',
  'open-box': 'border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300',
};

export function ListingCard({ listing, dealLabel = null, peerCount, productHref }: ListingCardProps) {
  const { t, lang } = useI18n();
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(listing.imageUrl) && !imageFailed;

  const conditionLabel =
    listing.condition === 'new'
      ? t('conditions.new')
      : listing.condition === 'used'
        ? t('conditions.used')
        : t('conditions.openBox');
  const sourceName = lang === 'ar' ? listing.sourceNameAr : listing.sourceName;
  const categoryLabel = CATEGORY_LABELS[listing.category]?.[lang] ?? listing.category;
  const city = formatCity(listing.city, lang);
  const priceDrop =
    listing.previousPriceEgp !== null && listing.previousPriceEgp !== undefined && listing.priceEgp !== null
      ? listing.previousPriceEgp - listing.priceEgp
      : 0;

  return (
    <article className="card-rise group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card/85 backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:border-primary/45 hover:bg-card hover:shadow-2xl hover:shadow-primary/10">
      <a
        href={listing.url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="product-stage relative block aspect-square overflow-hidden border-b border-border/60"
        aria-label={`${listing.title} — ${t('listing.viewOriginal')}`}
      >
        {showImage ? (
          // External seller image: never rehosted, loaded lazily from the original source.
          <img
            src={listing.imageUrl as string}
            alt={listing.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
          />
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-500">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/75 shadow-sm ring-1 ring-slate-900/5">
              <CategoryIcon category={listing.category} className="h-6 w-6 text-slate-400" />
            </span>
            <span className="px-4 text-center text-[11px] font-bold text-slate-500">{categoryLabel}</span>
          </span>
        )}

        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-primary/0 via-primary/12 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />

        <span className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5">
          <span
            className={cn(
              'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold backdrop-blur',
              CONDITION_STYLES[listing.condition] ?? 'border-border bg-background/80 text-foreground',
            )}
          >
            {conditionLabel}
          </span>
          <span className="flex flex-col items-end gap-1">
            {dealLabel === 'good-deal' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground shadow">
                <TagIcon className="h-3 w-3" />
                {t('listing.deal')}
              </span>
            ) : null}
            {dealLabel === 'scam' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-amber-950 shadow">
                {t('listing.scam')}
              </span>
            ) : null}
            {listing.isNew ? (
              <span className="inline-flex items-center rounded-full bg-background/85 px-2.5 py-0.5 text-[11px] font-semibold text-foreground backdrop-blur">
                {t('listing.newArrival')}
              </span>
            ) : null}
          </span>
        </span>

        {listing.availability === 'out-of-stock' ? (
          <span className="absolute inset-0 flex items-center justify-center bg-background/55 backdrop-blur-[1px]">
            <span className="rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-muted-foreground">
              {t('results.outOfStock')}
            </span>
          </span>
        ) : null}

        <span className="absolute bottom-2 start-2 inline-flex max-w-[calc(100%-1rem)] items-center gap-1 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium text-white shadow-sm ring-1 ring-white/10 backdrop-blur">
          <span className="truncate">{sourceName}</span>
        </span>
      </a>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 min-h-[2.6rem] text-sm font-semibold leading-6 text-foreground">
          <a href={listing.url} target="_blank" rel="noopener noreferrer nofollow" className="hover:text-primary">
            {listing.title}
          </a>
        </h3>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {city ? (
            <span className="inline-flex items-center gap-1">
              <MapPinIcon className="h-3 w-3" />
              {city}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="h-3 w-3" />
            {timeAgo(listing.lastChecked, lang)}
          </span>
          {peerCount && peerCount > 1 ? (
            <span className="font-medium text-primary">
              {peerCount} {t('listing.offers')}
            </span>
          ) : null}
        </div>

        <div className="mt-auto pt-3">
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[1.35rem] font-extrabold tracking-tight tabular-nums text-foreground">
                {listing.priceEgp !== null ? formatPrice(listing.priceEgp, lang) : t('listing.priceOnRequest')}
              </p>
              {dealLabel === 'overpriced' || dealLabel === 'overpriced-extreme' ? (
                <p
                  className={cn(
                    'mt-1 inline-flex max-w-full items-start gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold leading-4',
                    dealLabel === 'overpriced-extreme'
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : 'border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400',
                  )}
                >
                  <AlertIcon className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>{dealLabel === 'overpriced-extreme' ? t('listing.overpricedExtreme') : t('listing.overpriced')}</span>
                </p>
              ) : null}
              {priceDrop > 0 ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="line-through opacity-60">{formatPrice(listing.previousPriceEgp, lang)}</span>
                  <span>↓ {formatPrice(priceDrop, lang)}</span>
                </p>
              ) : null}
            </div>
            <span
              className={cn(
                'mb-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                listing.availability === 'in-stock'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-muted text-muted-foreground',
              )}
            >
              {listing.availability === 'in-stock'
                ? t('results.inStock')
                : listing.availability === 'out-of-stock'
                  ? t('results.outOfStock')
                  : t('listing.unknownAvailability')}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-stretch gap-2">
            {productHref ? (
              <Link
                href={productHref}
                className="btn-ghost min-h-9 min-w-[5.5rem] flex-1 rounded-lg px-2 py-1.5 text-xs leading-tight"
              >
                {t('listing.viewProduct')}
              </Link>
            ) : null}
            <a
              href={listing.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="btn-brand min-h-9 min-w-[5.5rem] flex-1 rounded-lg px-2 py-1.5 text-xs leading-tight"
            >
              {t('listing.viewOriginal')}
              <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
