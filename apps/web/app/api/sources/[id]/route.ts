import { NextResponse } from 'next/server';
import { getCatalogMeta, getSourceCatalogStats } from '@/lib/market/repository';
import { getSourceDefinition } from '@/lib/market/sources';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

export async function GET(_request: Request, context: RouteContext) {
  const source = getSourceDefinition(context.params.id);
  if (!source) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  return NextResponse.json({
    source,
    stats: getSourceCatalogStats().get(source.id) ?? null,
    meta: getCatalogMeta(),
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: 'database_not_configured', message: 'Source settings need DATABASE_URL; the catalog itself is read-only.' },
      { status: 503 },
    );
  }

  const body = await request.json().catch(() => ({}));
  const { enabled, status } = (body ?? {}) as { enabled?: boolean; status?: string };
  const { db, sources } = await import('@egy/shared');
  const { eq } = await import('drizzle-orm');

  const rows = await db
    .update(sources)
    .set({ enabled: enabled ?? undefined, status: status ?? undefined, updatedAt: new Date() })
    .where(eq(sources.id, Number(context.params.id)))
    .returning();

  if (rows.length === 0) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  return NextResponse.json({ source: rows[0] });
}
