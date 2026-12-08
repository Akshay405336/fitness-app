import { type NextRequest, NextResponse } from 'next/server';

import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from '@/lib/auth/auth-constants';
import {
  buildNoStoreHeaders,
  callBackendAuth,
  clearAuthCookies,
  validateSameOriginRequest,
} from '@/lib/auth/bff-server';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const csrfError = validateSameOriginRequest(request);
  if (csrfError) {
    return csrfError;
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;

  try {
    await callBackendAuth('/admin/auth/logout', {
      method: 'POST',
      accessToken,
      body: refreshToken ? { refreshToken } : {},
      userAgent: request.headers.get('user-agent'),
      requestId: request.headers.get('x-request-id'),
    });
  } catch {
    // Always clear browser cookies even if backend call fails.
  }

  const response = NextResponse.json(
    {
      success: true,
      data: { loggedOut: true },
      requestId: request.headers.get('x-request-id') ?? 'logout',
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers: buildNoStoreHeaders() },
  );
  clearAuthCookies(response);
  return response;
}
