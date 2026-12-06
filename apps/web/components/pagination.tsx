import Link from 'next/link';
import type { Dictionary } from '@/lib/i18n/config';
import type { MarketSearchFilters } from '@/lib/market/types';
import { searchHref } from '@/lib/market/params';
import { cn } from '@/lib/utils';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

interface PaginationProps {
  page: number;
  totalPages: number;
  filters: MarketSearchFilters;
  dict: Dictionary;
  basePath?: string;
}

export function Pagination({ page, totalPages, filters, dict, basePath = '/results' }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  for (let index = start; index <= end; index += 1) pages.push(index);

  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label={dict.results.page}>
      {page > 1 ? (
        <Link
          href={searchHref(basePath, filters, { page: page - 1 })}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronRightIcon className="h-4 w-4 rtl:hidden" />
          <ChevronLeftIcon className="hidden h-4 w-4 rtl:block" />
          {dict.results.prev}
        </Link>
      ) : null}

      {start > 1 ? (
        <>
          <Link
            href={searchHref(basePath, filters, { page: 1 })}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            1
          </Link>
          {start > 2 ? <span className="px-1 text-xs text-muted-foreground">…</span> : null}
        </>
      ) : null}

      {pages.map((entry) => (
        <Link
          key={entry}
          href={searchHref(basePath, filters, { page: entry })}
          aria-current={entry === page ? 'page' : undefined}
          className={cn(
            'inline-flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-semibold transition-colors',
            entry === page
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-muted-foreground hover:text-foreground',
          )}
        >
          {entry}
        </Link>
      ))}

      {end < totalPages ? (
        <>
          {end < totalPages - 1 ? <span className="px-1 text-xs text-muted-foreground">…</span> : null}
          <Link
            href={searchHref(basePath, filters, { page: totalPages })}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            {totalPages}
          </Link>
        </>
      ) : null}

      {page < totalPages ? (
        <Link
          href={searchHref(basePath, filters, { page: page + 1 })}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {dict.results.next}
          <ChevronLeftIcon className="h-4 w-4 rtl:hidden" />
          <ChevronRightIcon className="hidden h-4 w-4 rtl:block" />
        </Link>
      ) : null}
    </nav>
  );
}
