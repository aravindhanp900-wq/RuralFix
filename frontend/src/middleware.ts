import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isAuthenticationRequiredPath } from './services/firebase/rbac';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static assets, Next internals, and API routes (APIs enforce their own token verification)
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname === '/favicon.ico' ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  if (!isAuthenticationRequiredPath(pathname)) {
    return NextResponse.next();
  }

  const sessionToken = request.cookies.get('rf_id_token')?.value;

  if (!sessionToken) {
    return NextResponse.redirect(new URL('/unauthorized', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
