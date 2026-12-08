import { type AdminTokenPairResponse, AUTH_ERROR_CODES } from '@fitness/contracts';
import { type NextRequest, NextResponse } from 'next/server';

import { REFRESH_COOKIE_NAME } from '@/lib/auth/auth-constants';
import {
  applyAuthCookies,
  buildNoStoreHeaders,
  callBackendAuth,
  clearAuthCookies,
  extractSuccessData,
  validateSameOriginRequest,
} from '@/lib/auth/bff-server';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const csrfError = validateSameOriginRequest(request);
  if (csrfError) {
    return csrfError;
  }

  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  if (!refreshToken) {
    const response = NextResponse.json(
      {
        success: false,
        error: {
          code: AUTH_ERROR_CODES.INVALID_REFRESH_TOKEN,
          message: 'Refresh session is missing.',
        },
        requestId: request.headers.get('x-request-id') ?? 'missing-refresh',
        timestamp: new Date().toISOString(),
      },
      { status: 401, headers: buildNoStoreHeaders() },
    );
    clearAuthCookies(response);
    return response;
  }

  const backend = await callBackendAuth('/admin/auth/refresh', {
    method: 'POST',
    body: { refreshToken },
    userAgent: request.headers.get('user-agent'),
    requestId: request.headers.get('x-request-id'),
  });

  const rotated = extractSuccessData<AdminTokenPairResponse>(backend.payload);
  if (backend.status !== 200 || !rotated) {
    const response = NextResponse.json(backend.payload, {
      status: backend.status || 401,
      headers: buildNoStoreHeaders(),
    });
    clearAuthCookies(response);
    return response;
  }

  const response = NextResponse.json(
    {
      success: true,
      data: {
        admin: rotated.admin,
        sessionId: rotated.sessionId,
      },
      requestId: backend.requestId ?? 'refresh',
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers: buildNoStoreHeaders() },
  );

  applyAuthCookies(response, rotated);
  return response;
}
