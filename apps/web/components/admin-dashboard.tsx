'use client';

import { useCallback, useEffect, useState } from 'react';

export interface AdminSource {
  id: number;
  name: string;
  slug: string;
  type: string;
  condition: string;
  rateLimitMs: number;
  enabled: boolean;
  status: string;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  failureCount: number;
  listingCount: number;
}

export function AdminDashboard() {
  const [sources, setSources] = useState<AdminSource[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const response = await fetch('/api/sources');
    const json = (await response.json()) as { sources?: AdminSource[] };
    setSources(json.sources ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = async (source: AdminSource, enabled: boolean) => {
    await fetch(`/api/sources/${source.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
    await load();
  };

  const runNow = async (source: AdminSource) => {
    await fetch(`/api/sources/${source.id}/run`, { method: 'POST' });
    await load();
  };

  if (loading) {
    return <p className="text-muted-foreground">Loading sources…</p>;
  }

  return (
    <div className="space-y-4">
      {sources.map((source) => (
        <div key={source.id} className="flex items-center justify-between rounded-xl border p-4">
          <div>
            <div className="font-semibold">{source.name}</div>
            <div className="text-sm text-muted-foreground">
              {source.slug} · {source.type} · status: {source.status}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={source.enabled}
                onChange={(event) => void toggle(source, event.target.checked)}
              />
              Enabled
            </label>
            <button type="button" className="rounded-md border px-3 py-1 text-sm" onClick={() => void runNow(source)}>
              Run now
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
