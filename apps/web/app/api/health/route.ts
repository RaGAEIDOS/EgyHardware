import { NextResponse } from 'next/server';
import { db, sources } from '@egy/shared';

export const dynamic = 'force-dynamic';

export async function GET() {
  const rows = await db.select().from(sources);
  return NextResponse.json({ sources: rows, timestamp: new Date().toISOString() });
}
