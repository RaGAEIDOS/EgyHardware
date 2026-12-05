import { NextRequest, NextResponse } from 'next/server';
import { db, sources } from '@egy/shared';
import { eq } from 'drizzle-orm';

interface RouteContext {
  params: { id: string };
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const body = await request.json();
  const { enabled, status } = body ?? {};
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
