import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function databaseNotConfigured() {
  return NextResponse.json(
    {
      error: 'database_not_configured',
      message: 'Saved-search alerts need DATABASE_URL. Browsing, search and the PC builder work without a database.',
    },
    { status: 503 },
  );
}

export async function GET(request: NextRequest) {
  if (!process.env.DATABASE_URL) return databaseNotConfigured();

  const userId = request.nextUrl.searchParams.get('userId') ?? 'anonymous';
  const { db, savedSearches } = await import('@egy/shared');
  const { eq } = await import('drizzle-orm');
  const rows = await db.select().from(savedSearches).where(eq(savedSearches.userId, userId));
  return NextResponse.json({ savedSearches: rows });
}

export async function POST(request: NextRequest) {
  if (!process.env.DATABASE_URL) return databaseNotConfigured();

  const body = await request.json().catch(() => ({}));
  const { userId, query, category, maxPrice, notifyVia } = (body ?? {}) as {
    userId?: string;
    query?: string;
    category?: string | null;
    maxPrice?: number | null;
    notifyVia?: string;
  };
  if (!query) {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const { db, savedSearches } = await import('@egy/shared');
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
