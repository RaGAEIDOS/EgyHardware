import Link from 'next/link';
import type { Dictionary } from '@/lib/i18n/config';
import { SearchIcon } from './icons';

interface EmptyStateProps {
  dict: Dictionary;
  query?: string;
  suggestions?: string[];
}

export function EmptyState({ dict, query, suggestions = [] }: EmptyStateProps) {
  return (
    <div className="surface flex flex-col items-center px-6 py-14 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/18 to-transparent text-primary shadow-lg shadow-primary/10">
        <SearchIcon className="h-6 w-6" />
      </span>
      <h2 className="mt-4 text-lg font-bold">{dict.results.noResults}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{dict.results.noResultsHint}</p>
      {suggestions.length > 0 ? (
        <div className="mt-5">
          <p className="text-xs font-semibold text-muted-foreground">{dict.results.trySearch}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {suggestions.map((suggestion) => (
              <Link
                key={suggestion}
                href={`/results?q=${encodeURIComponent(suggestion)}`}
                className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
              >
                {suggestion}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
      {query ? (
        <Link href="/used" className="btn-brand mt-5 h-10 rounded-full px-5 text-sm">
          {dict.home.usedCta}
        </Link>
      ) : null}
    </div>
  );
}
