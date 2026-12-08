import { type AdminTokenPairResponse, ERROR_CODES } from '@fitness/contracts';
import { type NextRequest, NextResponse } from 'next/server';

import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from '@/lib/auth/auth-constants';
import {
  applyAuthCookies,
  buildNoStoreHeaders,
  callBackendAuth,
  extractSuccessData,
  validateSameOriginRequest,
} from '@/lib/auth/bff-server';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const csrfError = validateSameOriginRequest(request);
  if (csrfError) {
    return csrfError;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: ERROR_CODES.VALIDATION_ERROR, message: 'Invalid JSON request body.' },
        requestId: request.headers.get('x-request-id') ?? 'invalid-json',
        timestamp: new Date().toISOString(),
      },
      { status: 400, headers: buildNoStoreHeaders() },
    );
  }

  const backend = await callBackendAuth('/admin/auth/login', {
    method: 'POST',
    body,
    userAgent: request.headers.get('user-agent'),
    requestId: request.headers.get('x-request-id'),
  });

  const tokenPair = extractSuccessData<AdminTokenPairResponse>(backend.payload);
  if (backend.status !== 200 || !tokenPair) {
    return NextResponse.json(backend.payload, {
      status: backend.status || 500,
      headers: buildNoStoreHeaders(),
    });
  }

  const response = NextResponse.json(
    {
      success: true,
      data: {
        admin: tokenPair.admin,
        sessionId: tokenPair.sessionId,
      },
      requestId: backend.requestId ?? 'login',
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers: buildNoStoreHeaders() },
  );

  // Ensure any stale cookies are replaced with fresh HttpOnly cookies.
  response.cookies.delete(ACCESS_COOKIE_NAME);
  response.cookies.delete(REFRESH_COOKIE_NAME);
  applyAuthCookies(response, tokenPair);
  return response;
}
