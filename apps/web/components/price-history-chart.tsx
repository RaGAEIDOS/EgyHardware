'use client';

import { formatPrice } from '@/lib/format';

export interface PricePoint {
  priceEgp: number;
  recordedAt: string;
}

interface PriceHistoryChartProps {
  data: PricePoint[];
  height?: number;
  emptyLabel?: string;
  lang?: 'ar' | 'en';
}

export function PriceHistoryChart({ data, height = 160, emptyLabel = '—', lang = 'ar' }: PriceHistoryChartProps) {
  if (data.length < 2) {
    return <p className="py-6 text-center text-xs leading-6 text-muted-foreground">{emptyLabel}</p>;
  }
  const prices = data.map((point) => point.priceEgp);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const points = data
    .map((point, index) => {
      const x = (index / Math.max(1, data.length - 1)) * 100;
      const y = 38 - ((point.priceEgp - min) / range) * 32;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
  const area = `0,40 ${points} 100,40`;

  return (
    <div>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" style={{ width: '100%', height }} className="w-full" role="img" aria-label="Price history">
        <defs>
          <linearGradient id="price-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.28" />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#price-area)" />
        <polyline points={points} fill="none" stroke="hsl(var(--primary))" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{formatPrice(min, lang)}</span>
        <span>{formatPrice(max, lang)}</span>
      </div>
    </div>
  );
}
