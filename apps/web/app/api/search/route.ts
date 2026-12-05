import { NextRequest, NextResponse } from 'next/server';
import { and, asc, desc, eq, gte, ilike, lte, sql, type SQL } from 'drizzle-orm';
import { db, listings, sources } from '@egy/shared';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const q = sp.get('q')?.trim() ?? '';
  const category = sp.get('category') ?? undefined;
  const condition = sp.get('condition') ?? undefined;
  const min = sp.get('min') ? Number(sp.get('min')) : undefined;
  const max = sp.get('max') ? Number(sp.get('max')) : undefined;
  const city = sp.get('city') ?? undefined;
  const source = sp.get('source') ?? undefined;
  const sort = sp.get('sort') ?? 'cheapest';
  const page = Math.max(1, Number(sp.get('page') ?? '1'));
  const pageSize = 20;

  const conditions: SQL[] = [];
  if (q) conditions.push(ilike(listings.title, `%${q}%`));
  if (category) conditions.push(eq(listings.category ?? '', category));
  if (condition) conditions.push(eq(listings.condition, condition));
  if (min !== undefined) conditions.push(gte(listings.priceEgp, min));
  if (max !== undefined) conditions.push(lte(listings.priceEgp, max));
  if (city) conditions.push(eq(listings.city ?? '', city));
  if (source) conditions.push(eq(sources.name, source));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const items = await db
    .select({ listing: listings, source: sources })
    .from(listings)
    .leftJoin(sources, eq(listings.sourceId, sources.id))
    .where(where)
    .orderBy(sort === 'newest' ? desc(listings.firstSeen) : asc(listings.priceEgp))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const countRows = await db.select({ value: sql<number>`count(*)` }).from(listings).where(where);
  const total = Number(countRows[0]?.value ?? 0);

  const listingRows = items.map((row) => ({ ...row.listing, sourceName: row.source?.name ?? null }));

  return NextResponse.json({ items: listingRows, total, page, pageSize });
}
