import type { MarketListing } from '@/lib/market/types';
import { assessMarketDeal, productSlugForListing, getProductBySlug } from '@/lib/market/repository';
import { ListingCard } from './listing-card';

interface ListingGridProps {
  listings: MarketListing[];
  columns?: 'default' | 'wide';
  showEmpty?: boolean;
}

export function ListingGrid({ listings, columns = 'default' }: ListingGridProps) {
  return (
    <div
      className={
        columns === 'wide'
          ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'
          : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
      }
    >
      {listings.map((listing) => {
        const slug = productSlugForListing(listing);
        const product = slug ? getProductBySlug(slug) : undefined;
        return (
          <ListingCard
            key={listing.id}
            listing={listing}
            dealLabel={assessMarketDeal(listing)}
            productHref={slug ? `/products/${slug}` : null}
            peerCount={product?.offers.length}
          />
        );
      })}
    </div>
  );
}
