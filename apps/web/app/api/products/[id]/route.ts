import { NextResponse } from 'next/server';
import { getProductBySlug } from '@/lib/market/repository';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

export async function GET(_request: Request, context: RouteContext) {
  const product = getProductBySlug(context.params.id);
  if (!product) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  return NextResponse.json({ product, listings: product.offers });
}
