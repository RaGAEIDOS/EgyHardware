'use client';

import { Badge } from '@/components/ui/badge';
import { useI18n } from '@/lib/i18n';
import { assessDeal } from '@/lib/deal';
import { formatPrice, timeAgo } from '@/lib/format';
import type { MockListing } from '@/lib/mock-data';
import { mockListings } from '@/lib/mock-data';

interface ListingCardProps {
  listing: MockListing;
}

export function ListingCard({ listing }: ListingCardProps) {
  const { t, lang } = useI18n();
  const conditionLabel =
    listing.condition === 'new'
      ? t('results.condition.new')
      : listing.condition === 'used'
        ? t('results.condition.used')
        : t('results.condition.openBox');
  const href = listing.url;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow transition-shadow hover:shadow-md">
      <a href={href} target="_blank" rel="noopener noreferrer" className="relative block aspect-video w-full bg-muted">
        {listing.thumbnailUrl ? (
          <img src={listing.thumbnailUrl} alt={listing.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">🖥️</div>
        )}
      </a>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{listing.source}</Badge>
          <Badge>{conditionLabel}</Badge>
        </div>
        {(() => {
          const dealLabel = assessDeal(listing, mockListings);
          if (dealLabel === 'good-deal') {
            return <Badge variant="deal">{t('listing.deal')}</Badge>;
          }
          if (dealLabel === 'scam') {
            return <Badge variant="scam">{t('listing.scam')}</Badge>;
          }
          return null;
        })()}
        <h3 className="text-base font-semibold leading-tight">
          <a href={href} target="_blank" rel="noopener noreferrer" className="hover:underline">
            {listing.title}
          </a>
        </h3>
        <div className="text-xl font-bold">{formatPrice(listing.priceEgp, lang)}</div>
        <div className="text-sm text-muted-foreground">
          {listing.city} · {timeAgo(listing.firstSeen, lang)}
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex h-9 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('listing.viewOriginal')}
        </a>
      </div>
    </article>
  );
}
