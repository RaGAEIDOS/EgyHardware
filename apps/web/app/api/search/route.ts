import { NextRequest, NextResponse } from 'next/server';
import { parseSearchFilters } from '@/lib/market/params';
import { searchListings } from '@/lib/market/repository';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const filters = parseSearchFilters({
    q: sp.get('q') ?? undefined,
    category: sp.get('category') ?? undefined,
    condition: sp.get('condition') ?? undefined,
    source: sp.get('source') ?? undefined,
    city: sp.get('city') ?? undefined,
    availability: sp.get('availability') ?? undefined,
    min: sp.get('min') ?? undefined,
    max: sp.get('max') ?? undefined,
    sort: sp.get('sort') ?? undefined,
    page: sp.get('page') ?? undefined,
  });

  const pageSizeParam = Number(sp.get('pageSize') ?? '20');
  const result = searchListings({
    ...filters,
    pageSize: Number.isFinite(pageSizeParam) ? Math.min(48, Math.max(1, Math.floor(pageSizeParam))) : 20,
  });

  return NextResponse.json({
    items: result.listings,
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    facets: result.facets,
    lastUpdated: result.lastUpdated,
    query: result.query,
  });
}
