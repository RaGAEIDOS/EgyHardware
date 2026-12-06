import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const LANG_COOKIE = 'egyhardware-lang';
const ADMIN_SESSION_TOKEN = process.env.ADMIN_SESSION_TOKEN;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Shareable language links: /?lang=en sets the cookie and removes the param.
  if (!pathname.startsWith('/api') && !pathname.startsWith('/_next')) {
    const lang = request.nextUrl.searchParams.get('lang');
    if (lang === 'ar' || lang === 'en') {
      const url = request.nextUrl.clone();
      url.searchParams.delete('lang');
      const response = NextResponse.redirect(url);
      response.cookies.set(LANG_COOKIE, lang, {
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
        sameSite: 'lax',
      });
      return response;
    }
  }

  if (pathname.startsWith('/admin')) {
    // The admin dashboard is disabled unless an explicit session token is configured.
    const token = request.cookies.get('admin_session')?.value;
    if (!ADMIN_SESSION_TOKEN || token !== ADMIN_SESSION_TOKEN) {
      const url = request.nextUrl.clone();
      url.pathname = '/';
      url.search = '';
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
