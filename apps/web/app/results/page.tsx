import { CATEGORIES, CATEGORY_LABELS } from '@/lib/categories';
import { dealRatio } from '@/lib/deal';
import { mockListings, type MockListing } from '@/lib/mock-data';
import { ListingCard } from '@/components/listing-card';
import { Disclaimer } from '@/components/disclaimer';
import { Input } from '@/components/ui/input';
import ar from '@/lib/i18n/ar';
import Link from 'next/link';

interface ResultsPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
}

export default function ResultsPage({ searchParams }: ResultsPageProps) {
  const params = (searchParams ?? {}) as Record<string, string | undefined>;
  const q = (params.q ?? '').trim();
  const category = params.category ?? '';
  const condition = params.condition ?? '';
  const source = params.source ?? '';
  const sort = params.sort ?? 'cheapest';

  const query = q.toLowerCase();
  const filtered = mockListings.filter((listing) => {
    if (category && listing.category !== category) return false;
    if (condition && listing.condition !== condition) return false;
    if (source && listing.source !== source) return false;
    if (query) {
      const haystack = [listing.title, listing.brand ?? '', listing.model ?? '', listing.category, listing.city ?? '']
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a: MockListing, b: MockListing) => {
    if (sort === 'newest') {
      return new Date(b.firstSeen).getTime() - new Date(a.firstSeen).getTime();
    }
    if (sort === 'bestDeal') {
      const ratioA = dealRatio(a, mockListings);
      const ratioB = dealRatio(b, mockListings);
      if (ratioA === null && ratioB === null) return 0;
      if (ratioA === null) return 1;
      if (ratioB === null) return -1;
      if (ratioA !== ratioB) return ratioB - ratioA;
      return (a.priceEgp ?? Number.POSITIVE_INFINITY) - (b.priceEgp ?? Number.POSITIVE_INFINITY);
    }
    return (a.priceEgp ?? Number.POSITIVE_INFINITY) - (b.priceEgp ?? Number.POSITIVE_INFINITY);
  });

  const sources = Array.from(new Set(mockListings.map((listing) => listing.source)));

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16">
      <div className="py-10">
        <h1 className="text-3xl font-bold tracking-tight">{ar.results.title}</h1>
        <p className="mt-2 text-muted-foreground">{ar.results.resultsFor}</p>
        {q && <p className="mt-1 text-xl font-semibold">“{q}”</p>}
      </div>

      <form action="/results" method="get" className="mb-8 flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:flex-wrap">
        {q && <Input name="q" defaultValue={q} placeholder={ar.home.searchPlaceholder} className="sm:min-w-[240px]" />}
        <select name="category" defaultValue={category} className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm">
          <option value="">{ar.results.allConditions}</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]?.ar ?? c}
            </option>
          ))}
        </select>
        <select name="condition" defaultValue={condition} className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm">
          <option value="">{ar.results.allConditions}</option>
          <option value="new">{ar.results.condition.new}</option>
          <option value="used">{ar.results.condition.used}</option>
          <option value="open-box">{ar.results.condition.openBox}</option>
        </select>
        <select name="source" defaultValue={source} className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm">
          <option value="">{ar.results.allSources}</option>
          {sources.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select name="sort" defaultValue={sort} className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm">
          <option value="cheapest">{ar.results.sort.cheapest}</option>
          <option value="newest">{ar.results.sort.newest}</option>
          <option value="bestDeal">{ar.results.sort.bestDeal}</option>
        </select>
        <Link href="/results" className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground">
          {ar.results.clearFilters}
        </Link>
      </form>

      {sorted.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">{ar.results.noResults}</p>
      )}

      <Disclaimer />
    </main>
  );
}
