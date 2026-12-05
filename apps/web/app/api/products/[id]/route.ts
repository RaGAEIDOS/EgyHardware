import { NextResponse } from 'next/server';
import { db, listings, products } from '@egy/shared';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

export async function GET(_request: Request, context: RouteContext) {
  const product = await db.select().from(products).where(eq(products.id, context.params.id)).limit(1);
  if (product.length === 0) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  const productListings = await db
    .select({ listing: listings })
    .from(listings)
    .where(eq(listings.model ?? '', context.params.id))
    .limit(50);
  return NextResponse.json({ product: product[0], listings: productListings.map((row) => row.listing) });
}
