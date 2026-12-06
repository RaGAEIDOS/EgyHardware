import { NextResponse } from 'next/server';
import { getCatalogMeta, getSourceCatalogStats } from '@/lib/market/repository';
import { SOURCE_DEFINITIONS } from '@/lib/market/sources';

export const dynamic = 'force-static';

export async function GET() {
  const stats = [...getSourceCatalogStats().values()];
  return NextResponse.json({
    sources: SOURCE_DEFINITIONS,
    stats,
    meta: getCatalogMeta(),
  });
}
