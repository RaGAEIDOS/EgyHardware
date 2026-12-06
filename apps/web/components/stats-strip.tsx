import type { Dictionary, Lang } from '@/lib/i18n/config';
import type { HomeStats } from '@/lib/market/repository';

export function StatsStrip({ stats, dict, lang }: { stats: HomeStats; dict: Dictionary; lang: Lang }) {
  const items = [
    { label: dict.home.stats.listings, value: stats.total.toLocaleString('en-US'), accent: false },
    { label: dict.home.stats.used, value: stats.used.toLocaleString('en-US'), accent: false },
    { label: dict.home.stats.sources, value: stats.sources.toLocaleString('en-US'), accent: false },
    { label: dict.home.stats.newThisRun, value: stats.newThisRun.toLocaleString('en-US'), accent: true },
    { label: dict.home.stats.products, value: stats.products.toLocaleString('en-US'), accent: false },
    { label: dict.home.stats.updated, value: formatRelative(stats.lastUpdated, lang), accent: false },
  ];

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/60 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((item) => (
        <div key={item.label} className="bg-card px-4 py-3.5 text-center">
          <dd className={`text-lg font-extrabold tabular-nums ${item.accent ? 'text-primary' : 'text-foreground'}`}>
            {item.value}
          </dd>
          <dt className="mt-0.5 text-[11px] text-muted-foreground">{item.label}</dt>
        </div>
      ))}
    </dl>
  );
}

function formatRelative(iso: string, lang: Lang): string {
  const hours = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 3600000));
  if (hours < 1) return lang === 'ar' ? 'الآن' : 'now';
  if (hours < 24) return lang === 'ar' ? `قبل ${hours} ساعة` : `${hours}h ago`;
  const days = Math.round(hours / 24);
  return lang === 'ar' ? `قبل ${days} يوم` : `${days}d ago`;
}
