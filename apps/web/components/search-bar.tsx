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
    <form action="/results" method="get" role="search" className={cn('group relative w-full', className)}>
      <SearchIcon className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        className={cn(
          'w-full rounded-full border border-border/80 bg-background/70 text-sm text-foreground shadow-sm outline-none backdrop-blur transition-all placeholder:text-muted-foreground/80 hover:border-primary/30 focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10',
          compact ? 'h-9 pe-3 ps-9' : 'h-12 pe-28 ps-11',
        )}
      />
      {!compact && buttonLabel ? (
        <button
          type="submit"
          className="btn-brand absolute end-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full px-4 text-sm shadow-md shadow-primary/20"
        >
          {buttonLabel}
        </button>
      ) : null}
    </form>
  );
}
