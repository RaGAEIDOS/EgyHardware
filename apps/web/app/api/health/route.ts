import { NextResponse } from 'next/server';
import { getCatalogMeta, getSourceCatalogStats } from '@/lib/market/repository';
import { SOURCE_DEFINITIONS } from '@/lib/market/sources';

export const dynamic = 'force-static';

export async function GET() {
  const stats = [...getSourceCatalogStats().values()];
  return NextResponse.json({
    status: 'ok',
    catalog: getCatalogMeta(),
    sources: {
      directory: SOURCE_DEFINITIONS.length,
      withListings: stats.length,
      listings: stats.reduce((sum, source) => sum + source.listings, 0),
    },
    services: {
      database: Boolean(process.env.DATABASE_URL),
      google: Boolean(process.env.GOOGLE_API_KEY && process.env.GOOGLE_CSE_ID),
      scraper: Boolean(process.env.SCRAPER_BASE_URL),
    },
    timestamp: new Date().toISOString(),
  });
}
