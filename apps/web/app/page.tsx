import Link from 'next/link';
import { CATEGORIES, CATEGORY_LABELS } from '@/lib/categories';
import { mockListings } from '@/lib/mock-data';
import { ListingCard } from '@/components/listing-card';
import { Disclaimer } from '@/components/disclaimer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ar from '@/lib/i18n/ar';

export default function HomePage() {
  const latestDeals = [...mockListings]
    .sort((a, b) => (a.priceEgp ?? Number.POSITIVE_INFINITY) - (b.priceEgp ?? Number.POSITIVE_INFINITY))
    .slice(0, 3);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16">
      <section className="py-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">EgyHardware</h1>
        <p className="mt-4 text-lg text-muted-foreground">{ar.home.subtitle}</p>
        <form action="/results" method="get" className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 sm:flex-row">
          <Input name="q" placeholder={ar.home.searchPlaceholder} className="h-12" />
          <Button type="submit" className="h-12">
            {ar.home.searchButton}
          </Button>
        </form>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {CATEGORIES.map((category) => (
            <Link
              key={category}
              href={`/results?category=${category}`}
              className="inline-flex h-8 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              {CATEGORY_LABELS[category]?.ar ?? category}
            </Link>
          ))}
        </div>
      </section>

      <section className="py-8">
        <h2 className="text-2xl font-bold">{ar.home.latestDeals}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {latestDeals.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      <Disclaimer />
    </main>
  );
}
