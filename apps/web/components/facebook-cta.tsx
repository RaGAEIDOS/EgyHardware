import { cn } from '@/lib/utils';
import { directSearchUrl, getSourceDefinition } from '@/lib/market/sources';
import { ExternalLinkIcon, FacebookIcon } from './icons';

interface FacebookCtaProps {
  /** Search words handed to Facebook Marketplace (category name, current query, etc.). */
  query: string;
  label: string;
  hint?: string;
  className?: string;
}

/**
 * Contextual Facebook Marketplace deep link. Facebook exposes no public API for
 * Marketplace, so we open its search pre-filled with the same words — never scraped.
 */
export function FacebookCta({ query, label, hint, className }: FacebookCtaProps) {
  const source = getSourceDefinition('facebook-marketplace');
  const url = source ? directSearchUrl(source, query) : null;
  if (!url || !query.trim()) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={cn(
        'group flex items-center justify-between gap-3 rounded-xl border border-[#1877F2]/30 bg-[#1877F2]/[0.07] px-4 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1877F2]/55 hover:shadow-lg hover:shadow-[#1877F2]/15',
        className,
      )}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1877F2] text-white shadow-md shadow-[#1877F2]/30">
          <FacebookIcon className="h-4 w-4" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold">{label}</span>
          {hint ? (
            <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{hint}</span>
          ) : null}
        </span>
      </span>
      <ExternalLinkIcon className="h-4 w-4 shrink-0 text-[#1877F2] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </a>
  );
}
