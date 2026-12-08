// @vitest-environment node

import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { POST as refreshPost } from '@/app/api/auth/refresh/route';
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from '@/lib/auth/auth-constants';

describe('Next.js BFF Auth Routes & Cookie Security', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects cross-origin or missing-origin state-changing requests (CSRF protection)', async () => {
    const req = new NextRequest('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'https://evil.example.com',
      },
      body: JSON.stringify({ email: 'admin@fitness.dev', password: 'secret' }),
    });

    const res = await loginPost(req);
    expect(res.status).toBe(403);
  });

  it('sets HttpOnly SameSite=lax cookies on login and strips raw JWTs from browser JSON', async () => {
    const backendPayload = {
      success: true,
      data: {
        admin: {
          id: '11111111-1111-4111-8111-111111111111',
          firstName: 'Super',
          lastName: 'Admin',
          email: 'admin@fitness.dev',
          role: 'SUPER_ADMIN',
          status: 'ACTIVE',
          lastLoginAt: null,
          passwordChangedAt: null,
          createdAt: '2026-12-08T10:00:00.000Z',
        },
        sessionId: '22222222-2222-4222-8222-222222222222',
        accessToken: 'raw-access-jwt-secret',
        refreshToken: 'raw-refresh-jwt-secret',
        accessTokenExpiresAt: '2026-12-08T10:15:00.000Z',
        refreshTokenExpiresAt: '2026-12-15T10:00:00.000Z',
      },
      requestId: 'req_login',
      timestamp: '2026-12-08T10:00:00.000Z',
    };

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(JSON.stringify(backendPayload), {
          status: 200,
          headers: { 'content-type': 'application/json', 'x-request-id': 'req_login' },
        });
      }),
    );

    const req = new NextRequest('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify({ email: 'admin@fitness.dev', password: 'StrongPassword!123' }),
    });

    const res = await loginPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');

    const json = await res.json();
    expect(json.data.admin.email).toBe('admin@fitness.dev');
    expect(json.data.accessToken).toBeUndefined();
    expect(json.data.refreshToken).toBeUndefined();

    const accessCookie = res.cookies.get(ACCESS_COOKIE_NAME);
    const refreshCookie = res.cookies.get(REFRESH_COOKIE_NAME);
    expect(accessCookie?.value).toBe('raw-access-jwt-secret');
    expect(accessCookie?.httpOnly).toBe(true);
    expect(accessCookie?.sameSite).toBe('lax');
    expect(accessCookie?.path).toBe('/');
    expect(refreshCookie?.value).toBe('raw-refresh-jwt-secret');
    expect(refreshCookie?.httpOnly).toBe(true);
    expect(refreshCookie?.sameSite).toBe('lax');
  });

  it('clears authentication cookies when refresh fails or logout runs', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(
          JSON.stringify({
            success: false,
            error: { code: 'TOKEN_REUSE_DETECTED', message: 'Reused' },
            requestId: 'r_reuse',
            timestamp: '2026-12-08T10:00:00.000Z',
          }),
          { status: 401, headers: { 'content-type': 'application/json' } },
        );
      }),
    );

    const refreshReq = new NextRequest('http://localhost:3000/api/auth/refresh', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:3000',
        cookie: `${REFRESH_COOKIE_NAME}=old-token`,
      },
    });

    const refreshRes = await refreshPost(refreshReq);
    expect(refreshRes.status).toBe(401);
    expect(refreshRes.cookies.get(ACCESS_COOKIE_NAME)?.maxAge).toBe(0);
    expect(refreshRes.cookies.get(REFRESH_COOKIE_NAME)?.maxAge).toBe(0);

    const logoutReq = new NextRequest('http://localhost:3000/api/auth/logout', {
      method: 'POST',
      headers: { origin: 'http://localhost:3000' },
    });
    const logoutRes = await logoutPost(logoutReq);
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.cookies.get(ACCESS_COOKIE_NAME)?.maxAge).toBe(0);
    expect(logoutRes.cookies.get(REFRESH_COOKIE_NAME)?.maxAge).toBe(0);
  });
});
