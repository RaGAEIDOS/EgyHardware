import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const apiKey = request.headers.get('x-api-key') ?? bearerToken;
  const validKey = apiKey && apiKey === process.env.SCRAPER_API_KEY;

  if (!validKey) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const listings = Array.isArray(body) ? body : body?.listings;
  if (!Array.isArray(listings)) {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  // Phase 2: accept + validate payloads; persistence lands with the DB-backed pipeline.
  return NextResponse.json({ ok: true, ingested: listings.length });
}
