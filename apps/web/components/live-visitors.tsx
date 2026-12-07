'use client';

import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useOnlineVisitors } from './presence-provider';

export function LiveVisitors({
  variant = 'pill',
  className,
}: {
  variant?: 'pill' | 'bare';
  className?: string;
}) {
  const { t } = useI18n();
  const online = useOnlineVisitors();
  const label = t('presence.online');
  const count = online === null ? '···' : online.toLocaleString('en-US');
  const ariaLabel = online === null ? label : `${online.toLocaleString('en-US')} ${label}`;

  if (variant === 'bare') {
    return (
      <span
        className={cn('inline-flex items-center gap-2', className)}
        title={t('presence.hint')}
        aria-label={ariaLabel}
      >
        <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        <span className="tabular-nums">{count}</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-gradient-to-r from-emerald-500/20 to-teal-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-sm shadow-emerald-500/10 transition-colors hover:border-emerald-500/50 dark:text-emerald-300',
        className,
      )}
      title={t('presence.hint')}
      aria-label={ariaLabel}
    >
      <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
      </span>
      <span className="tabular-nums">{count}</span>
      <span className="font-medium opacity-80">{label}</span>
    </span>
  );
}
