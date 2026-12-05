import Link from 'next/link';
import { mockListings, mockProducts, type MockListing } from '@/lib/mock-data';
import { ListingCard } from '@/components/listing-card';
import { PriceHistoryChart } from '@/components/price-history-chart';
import { median } from '@/lib/deal';
import { formatPrice } from '@/lib/format';
import ar from '@/lib/i18n/ar';

interface ProductPageProps {
  params: { id: string };
}

export default function ProductPage({ params }: ProductPageProps) {
  const product = mockProducts.find((entry) => entry.id === params.id);

  if (!product) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 pb-16">
        <p className="py-16 text-center text-muted-foreground">{ar.results.noResults}</p>
      </main>
    );
  }

  const listings: MockListing[] = mockListings.filter(
    (listing) =>
      (product.brand && listing.brand === product.brand && listing.model === product.model) ||
      listing.model === product.model,
  );
  const newListings = listings.filter((listing) => listing.condition === 'new');
  const usedListings = listings.filter((listing) => listing.condition === 'used');

  const newPrices = newListings.map((listing) => listing.priceEgp).filter((price): price is number => price !== null);
  const usedPrices = usedListings.map((listing) => listing.priceEgp).filter((price): price is number => price !== null);
  const newMin = newPrices.length > 0 ? Math.min(...newPrices) : null;
  const newMedian = median(newPrices);
  const newMax = newPrices.length > 0 ? Math.max(...newPrices) : null;
  const usedMin = usedPrices.length > 0 ? Math.min(...usedPrices) : null;
  const usedMedian = median(usedPrices);
  const usedMax = usedPrices.length > 0 ? Math.max(...usedPrices) : null;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16">
      <div className="py-10">
        <Link href="/results" className="text-sm text-muted-foreground hover:underline">
          ← {ar.results.title}
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{product.name}</h1>
        <p className="mt-1 text-muted-foreground">{product.category}</p>
      </div>

      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-xl font-semibold">{ar.listing.deal} — {product.name}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border p-4">
            <h3 className="font-medium">{ar.results.condition.new}</h3>
            <p className="mt-2 text-sm">
              {ar.results.minPrice}: <span className="font-bold">{formatPrice(newMin)}</span>
            </p>
            <p className="mt-1 text-sm">
              {ar.results.medianPrice}: <span className="font-bold">{formatPrice(newMedian)}</span>
            </p>
            <p className="mt-1 text-sm">
              {ar.results.maxPrice}: <span className="font-bold">{formatPrice(newMax)}</span>
            </p>
          </div>
          <div className="rounded-lg border p-4">
            <h3 className="font-medium">{ar.results.condition.used}</h3>
            <p className="mt-2 text-sm">
              {ar.results.minPrice}: <span className="font-bold">{formatPrice(usedMin)}</span>
            </p>
            <p className="mt-1 text-sm">
              {ar.results.medianPrice}: <span className="font-bold">{formatPrice(usedMedian)}</span>
            </p>
            <p className="mt-1 text-sm">
              {ar.results.maxPrice}: <span className="font-bold">{formatPrice(usedMax)}</span>
            </p>
          </div>
        </div>
        <div className="mt-6">
          <h3 className="font-medium">{ar.listing.deal}</h3>
          <div className="mt-2">
            <PriceHistoryChart data={product.history} />
          </div>
        </div>
      </section>

      <section className="py-8">
        <h2 className="text-2xl font-bold">{ar.results.resultsFor} {product.name}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>
    </main>
  );
}
