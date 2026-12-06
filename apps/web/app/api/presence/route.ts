import { NextRequest, NextResponse } from 'next/server';
import { getOnlineVisitors, heartbeatVisitor } from '@/lib/presence';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const VISITOR_ID = /^[a-zA-Z0-9-]{8,64}$/;
const NO_STORE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' };

function respond(body: { online: number } | { error: string }, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  const visitorId = typeof body?.id === 'string' ? body.id : '';

  if (!VISITOR_ID.test(visitorId)) {
    return respond({ error: 'invalid_visitor' }, 400);
  }

  return respond({ online: heartbeatVisitor(visitorId) });
}

export async function GET() {
  return respond({ online: getOnlineVisitors() });
}
