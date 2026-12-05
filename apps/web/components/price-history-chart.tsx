'use client';

export interface PricePoint {
  priceEgp: number;
  recordedAt: string;
}

interface PriceHistoryChartProps {
  data: PricePoint[];
  height?: number;
}

export function PriceHistoryChart({ data, height = 180 }: PriceHistoryChartProps) {
  if (data.length < 2) {
    return <div className="text-sm text-muted-foreground">Not enough history yet.</div>;
  }
  const prices = data.map((point) => point.priceEgp);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const points = data
    .map((point, index) => {
      const x = (index / Math.max(1, data.length - 1)) * 100;
      const y = 40 - ((point.priceEgp - min) / range) * 36;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
  return (
    <div>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" style={{ width: '100%', height }} className="w-full">
        <polyline points={points} fill="none" stroke="hsl(221 83% 53%)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 flex justify-between text-xs text-muted-foreground">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}
