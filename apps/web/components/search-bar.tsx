import { cn } from '@/lib/utils';
import { SearchIcon } from './icons';

interface SearchBarProps {
  placeholder: string;
  buttonLabel?: string;
  defaultValue?: string;
  compact?: boolean;
  className?: string;
}

export function SearchBar({ placeholder, buttonLabel, defaultValue, compact = false, className }: SearchBarProps) {
  return (
    <form action="/results" method="get" role="search" className={cn('relative w-full', className)}>
      <SearchIcon className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        className={cn(
          'w-full rounded-full border border-border/80 bg-background/80 text-sm text-foreground shadow-sm outline-none transition-colors placeholder:text-muted-foreground/80 focus:border-primary/50 focus:ring-4 focus:ring-primary/10',
          compact ? 'h-9 pe-3 ps-9' : 'h-12 pe-28 ps-11',
        )}
      />
      {!compact && buttonLabel ? (
        <button
          type="submit"
          className="absolute end-1.5 top-1/2 inline-flex h-9 -translate-y-1/2 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {buttonLabel}
        </button>
      ) : null}
    </form>
  );
}
