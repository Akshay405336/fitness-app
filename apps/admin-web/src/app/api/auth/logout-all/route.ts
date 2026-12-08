import { type AdminTokenPairResponse } from '@fitness/contracts';
import { type NextRequest, NextResponse } from 'next/server';

import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from '@/lib/auth/auth-constants';
import {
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

  let accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  const userAgent = request.headers.get('user-agent');
  const requestId = request.headers.get('x-request-id');

  if (!accessToken && refreshToken) {
    const refreshed = await callBackendAuth('/admin/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      userAgent,
      requestId,
    });
    const tokens = extractSuccessData<AdminTokenPairResponse>(refreshed.payload);
    if (refreshed.status === 200 && tokens) {
      accessToken = tokens.accessToken;
    }
  }

  let backend = await callBackendAuth('/admin/auth/logout-all', {
    method: 'POST',
    accessToken,
    userAgent,
    requestId,
  });

  if (backend.status === 401 && refreshToken) {
    const refreshed = await callBackendAuth('/admin/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      userAgent,
      requestId,
    });
    const tokens = extractSuccessData<AdminTokenPairResponse>(refreshed.payload);
    if (refreshed.status === 200 && tokens) {
      backend = await callBackendAuth('/admin/auth/logout-all', {
        method: 'POST',
        accessToken: tokens.accessToken,
        userAgent,
        requestId,
      });
    }
  }

  const response = NextResponse.json(backend.payload, {
    status: backend.status,
    headers: buildNoStoreHeaders(),
  });
  if (backend.status === 200 || backend.status === 401) {
    clearAuthCookies(response);
  }
  return response;
}
