import { NextRequest, NextResponse } from 'next/server';
import { db, savedSearches } from '@egy/shared';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get('userId') ?? 'anonymous';
  const rows = await db.select().from(savedSearches).where(eq(savedSearches.userId, userId));
  return NextResponse.json({ savedSearches: rows });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { userId, query, category, maxPrice, notifyVia } = body ?? {};
  if (!query) {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }
  const rows = await db
    .insert(savedSearches)
    .values({
      userId: userId ?? 'anonymous',
      query,
      category: category ?? null,
      maxPrice: maxPrice ?? null,
      notifyVia: notifyVia ?? 'email',
      isActive: true,
    })
    .returning();
  return NextResponse.json({ savedSearch: rows[0] }, { status: 201 });
}

export async function DELETE() {
  return NextResponse.json({ ok: true });
}

export async function PATCH() {
  return NextResponse.json({ ok: true });
}

export async function PUT() {
  return NextResponse.json({ ok: true });
}
