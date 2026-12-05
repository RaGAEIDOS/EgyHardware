import { NextRequest, NextResponse } from 'next/server';
import { runSource } from '@egy/scraper';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

export async function POST(request: NextRequest, context: RouteContext) {
  const outcome = await runSource(context.params.id);
  return NextResponse.json({ outcome });
}
