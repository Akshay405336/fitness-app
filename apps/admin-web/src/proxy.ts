import { type AdminTokenPairResponse } from '@fitness/contracts';
import { type NextRequest, NextResponse } from 'next/server';

import {
  ACCESS_COOKIE_NAME,
  isValidSafeRedirectPath,
  REFRESH_COOKIE_NAME,
} from '@/lib/auth/auth-constants';
import {
  applyAuthCookies,
  callBackendAuth,
  clearAuthCookies,
  extractSuccessData,
} from '@/lib/auth/bff-server';

const PROTECTED_PREFIXES = ['/dashboard', '/account', '/workouts'];
const AUTH_ROUTES = ['/login'];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/icons') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  const protectedRoute = isProtectedPath(pathname);
  const authRoute = isAuthRoute(pathname);
  const rootRoute = pathname === '/';

  if (!protectedRoute && !authRoute && !rootRoute) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  const userAgent = request.headers.get('user-agent');
  const requestId = request.headers.get('x-request-id');

  let authenticated = false;
  let rotatedTokens: AdminTokenPairResponse | null = null;

  if (accessToken) {
    try {
      const meCheck = await callBackendAuth('/admin/auth/me', {
        method: 'GET',
        accessToken,
        userAgent,
        requestId,
      });
      if (meCheck.status === 200) {
        authenticated = true;
      }
    } catch {
      authenticated = false;
    }
  }

  if (!authenticated && refreshToken) {
    try {
      const refreshResult = await callBackendAuth('/admin/auth/refresh', {
        method: 'POST',
        body: { refreshToken },
        userAgent,
        requestId,
      });
      const candidate = extractSuccessData<AdminTokenPairResponse>(refreshResult.payload);
      if (refreshResult.status === 200 && candidate) {
        authenticated = true;
        rotatedTokens = candidate;
      }
    } catch {
      authenticated = false;
    }
  }

  if (rootRoute) {
    const targetUrl = request.nextUrl.clone();
    targetUrl.pathname = authenticated ? '/dashboard' : '/login';
    targetUrl.search = '';
    const response = NextResponse.redirect(targetUrl);
    if (rotatedTokens) {
      applyAuthCookies(response, rotatedTokens);
    } else if (!authenticated && (accessToken || refreshToken)) {
      clearAuthCookies(response);
    }
    return response;
  }

  if (authRoute) {
    if (authenticated) {
      const nextParam = request.nextUrl.searchParams.get('next');
      const targetPath = isValidSafeRedirectPath(nextParam);
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = targetPath;
      targetUrl.search = '';
      const response = NextResponse.redirect(targetUrl);
      if (rotatedTokens) {
        applyAuthCookies(response, rotatedTokens);
      }
      return response;
    }

    const response = NextResponse.next();
    if (accessToken || refreshToken) {
      clearAuthCookies(response);
    }
    return response;
  }

  // Protected routes
  if (!authenticated) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    const safeNext = isValidSafeRedirectPath(`${pathname}${search}`);
    loginUrl.search = safeNext !== '/dashboard' ? `?next=${encodeURIComponent(safeNext)}` : '';
    const response = NextResponse.redirect(loginUrl);
    if (accessToken || refreshToken) {
      clearAuthCookies(response);
    }
    return response;
  }

  if (rotatedTokens) {
    request.cookies.set(ACCESS_COOKIE_NAME, rotatedTokens.accessToken);
    request.cookies.set(REFRESH_COOKIE_NAME, rotatedTokens.refreshToken);
    const response = NextResponse.next({ request });
    applyAuthCookies(response, rotatedTokens);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/dashboard/:path*', '/account/:path*', '/workouts/:path*'],
};
