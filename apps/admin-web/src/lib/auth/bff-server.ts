import { type AdminTokenPairResponse, ERROR_CODES } from '@fitness/contracts';
import { type NextRequest, NextResponse } from 'next/server';

import { getPublicEnv, getServerEnv } from '@/config/env.schema';
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from '@/lib/auth/auth-constants';

export function getBackendApiBaseUrl(): string {
  const serverEnv = getServerEnv();
  const publicEnv = getPublicEnv();
  return (serverEnv.API_INTERNAL_URL ?? publicEnv.NEXT_PUBLIC_API_BASE_URL).replace(/\/+$/, '');
}

export function buildNoStoreHeaders(): Record<string, string> {
  return {
    'Cache-Control': 'no-store, no-cache, must-revalidate, private',
    Pragma: 'no-cache',
  };
}

export function validateSameOriginRequest(request: NextRequest): NextResponse | null {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (
    secFetchSite &&
    secFetchSite !== 'same-origin' &&
    secFetchSite !== 'same-site' &&
    secFetchSite !== 'none'
  ) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: ERROR_CODES.FORBIDDEN,
          message: 'Cross-origin state-changing request rejected.',
        },
        requestId: request.headers.get('x-request-id') ?? 'csrf-rejected',
        timestamp: new Date().toISOString(),
      },
      { status: 403, headers: buildNoStoreHeaders() },
    );
  }

  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const expectedOrigin = request.nextUrl.origin;

  if (origin) {
    if (origin !== expectedOrigin) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: ERROR_CODES.FORBIDDEN,
            message: 'Invalid request origin.',
          },
          requestId: request.headers.get('x-request-id') ?? 'csrf-rejected',
          timestamp: new Date().toISOString(),
        },
        { status: 403, headers: buildNoStoreHeaders() },
      );
    }
    return null;
  }

  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (refererOrigin === expectedOrigin) {
        return null;
      }
    } catch {
      // Fall through to rejection below.
    }
  }

  return NextResponse.json(
    {
      success: false,
      error: {
        code: ERROR_CODES.FORBIDDEN,
        message: 'Missing or invalid origin header for state-changing request.',
      },
      requestId: request.headers.get('x-request-id') ?? 'csrf-rejected',
      timestamp: new Date().toISOString(),
    },
    { status: 403, headers: buildNoStoreHeaders() },
  );
}

export function applyAuthCookies(response: NextResponse, tokens: AdminTokenPairResponse): void {
  const isSecure = process.env.NODE_ENV === 'production';

  response.cookies.set(ACCESS_COOKIE_NAME, tokens.accessToken, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    expires: new Date(tokens.accessTokenExpiresAt),
  });

  response.cookies.set(REFRESH_COOKIE_NAME, tokens.refreshToken, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    expires: new Date(tokens.refreshTokenExpiresAt),
  });
}

export function clearAuthCookies(response: NextResponse): void {
  const isSecure = process.env.NODE_ENV === 'production';

  response.cookies.set(ACCESS_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  response.cookies.set(REFRESH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function callBackendAuth(
  endpointPath: string,
  options: {
    method: 'GET' | 'POST' | 'DELETE';
    accessToken?: string;
    body?: unknown;
    userAgent?: string | null;
    requestId?: string | null;
  },
): Promise<{ status: number; payload: unknown; requestId: string | null }> {
  const baseUrl = getBackendApiBaseUrl();
  const url = `${baseUrl}${endpointPath}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : {}),
    ...(options.userAgent ? { 'User-Agent': options.userAgent } : {}),
    ...(options.requestId ? { 'X-Request-Id': options.requestId } : {}),
  };

  const backendResponse = await fetch(url, {
    method: options.method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });

  const contentType = backendResponse.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? ((await backendResponse.json()) as unknown)
    : null;

  return {
    status: backendResponse.status,
    payload,
    requestId: backendResponse.headers.get('x-request-id'),
  };
}

export function extractSuccessData<T>(payload: unknown): T | null {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'success' in payload &&
    (payload as { success: unknown }).success === true &&
    'data' in payload
  ) {
    return (payload as { data: T }).data;
  }
  return null;
}

export async function proxyAuthenticatedGetOrDelete(
  request: NextRequest,
  endpointPath: string,
  method: 'GET' | 'DELETE',
): Promise<NextResponse> {
  const accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  const userAgent = request.headers.get('user-agent');
  const requestId = request.headers.get('x-request-id');

  if (accessToken) {
    const primary = await callBackendAuth(endpointPath, {
      method,
      accessToken,
      userAgent,
      requestId,
    });

    if (primary.status !== 401) {
      return NextResponse.json(primary.payload, {
        status: primary.status,
        headers: {
          ...buildNoStoreHeaders(),
          ...(primary.requestId ? { 'X-Request-Id': primary.requestId } : {}),
        },
      });
    }
  }

  if (!refreshToken) {
    const unauthorized = NextResponse.json(
      {
        success: false,
        error: {
          code: 'AUTHENTICATION_REQUIRED',
          message: 'Authentication is required.',
        },
        requestId: requestId ?? 'bff-unauthenticated',
        timestamp: new Date().toISOString(),
      },
      { status: 401, headers: buildNoStoreHeaders() },
    );
    clearAuthCookies(unauthorized);
    return unauthorized;
  }

  const refreshed = await callBackendAuth('/admin/auth/refresh', {
    method: 'POST',
    body: { refreshToken },
    userAgent,
    requestId,
  });

  const rotatedTokens = extractSuccessData<AdminTokenPairResponse>(refreshed.payload);
  if (refreshed.status !== 200 || !rotatedTokens) {
    const failedResponse = NextResponse.json(refreshed.payload, {
      status: refreshed.status || 401,
      headers: buildNoStoreHeaders(),
    });
    clearAuthCookies(failedResponse);
    return failedResponse;
  }

  // Only retry idempotent GET after refresh; never blindly replay DELETE if its prior outcome was uncertain
  // (though here primary returned 401 before executing or wasn't sent yet because access cookie expired).
  const retried = await callBackendAuth(endpointPath, {
    method,
    accessToken: rotatedTokens.accessToken,
    userAgent,
    requestId,
  });

  const nextResponse = NextResponse.json(retried.payload, {
    status: retried.status,
    headers: {
      ...buildNoStoreHeaders(),
      ...(retried.requestId ? { 'X-Request-Id': retried.requestId } : {}),
    },
  });
  applyAuthCookies(nextResponse, rotatedTokens);
  return nextResponse;
}
