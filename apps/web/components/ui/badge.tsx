import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant = 'default' | 'outline' | 'deal' | 'scam';

export function Badge({ className, variant, ...props }: HTMLAttributes<HTMLDivElement> & { variant?: BadgeVariant }) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
        variant === 'deal' && 'border-green-500/50 bg-green-500/10 text-green-600',
        variant === 'scam' && 'border-red-500/50 bg-red-500/10 text-red-600',
        variant === 'outline' && 'text-muted-foreground',
        !variant && 'border-transparent bg-primary text-primary-foreground',
        className,
      )}
      {...props}
    />
  );
}
