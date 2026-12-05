import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const ADMIN_SESSION_TOKEN = process.env.ADMIN_SESSION_TOKEN ?? 'dev-admin-key';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith('/admin')) {
    const token = request.cookies.get('admin_session')?.value;
    if (token !== ADMIN_SESSION_TOKEN) {
      const url = request.nextUrl.clone();
      url.pathname = '/';
      url.search = '';
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/sources/:path*'],
};
