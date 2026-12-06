import { NextRequest, NextResponse } from 'next/server';
import { getSourceDefinition } from '@/lib/market/sources';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

export async function POST(_request: NextRequest, context: RouteContext) {
  const source = getSourceDefinition(context.params.id);
  if (!source) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const scraperBaseUrl = process.env.SCRAPER_BASE_URL;
  if (!scraperBaseUrl) {
    return NextResponse.json(
      {
        error: 'scraper_not_configured',
        message: 'Live scraping is optional. Set SCRAPER_BASE_URL to enable on-demand runs; the catalog refreshes via GitHub Actions.',
      },
      { status: 503 },
    );
  }

  try {
    const response = await fetch(`${scraperBaseUrl}/run?sourceId=${encodeURIComponent(source.id)}`, {
      method: 'POST',
      headers: process.env.SCRAPER_API_KEY ? { authorization: `Bearer ${process.env.SCRAPER_API_KEY}` } : undefined,
      cache: 'no-store',
    });
    const outcome = await response.json().catch(() => null);
    return NextResponse.json({ outcome }, { status: response.ok ? 200 : 502 });
  } catch {
    return NextResponse.json({ error: 'scraper_unreachable' }, { status: 502 });
  }
}
