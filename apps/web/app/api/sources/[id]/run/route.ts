import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

export async function POST(request: NextRequest, context: RouteContext) {
  const scraperBaseUrl = process.env.SCRAPER_BASE_URL ?? 'http://localhost:3001';
  const response = await fetch(`${scraperBaseUrl}/run?sourceId=${context.params.id}`);
  const outcome = await response.json();
  return NextResponse.json({ outcome });
}
