import { AUTH_ERROR_CODES } from '@fitness/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError, parseApiError } from '@/lib/api/api-error';
import { createHttpClient } from '@/lib/api/client';
import { buildQueryString } from '@/lib/api/query-string';

describe('Frontend API client, error handling & single-flight refresh', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('builds query strings skipping empty or undefined parameters', () => {
    expect(
      buildQueryString({
        page: 1,
        limit: 20,
        search: '',
        sortBy: undefined,
        tags: ['a', 'b'],
      }),
    ).toBe('?page=1&limit=20&tags=a&tags=b');
  });

  it('parses standard ApiErrorResponse payloads with requestId and details', () => {
    const err = parseApiError(400, {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: [{ field: 'name', message: 'Name is required' }],
      },
      requestId: 'req_abc',
      timestamp: '2026-12-07T00:00:00.000Z',
    });

    expect(err).toBeInstanceOf(ApiClientError);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.requestId).toBe('req_abc');
    expect(err.details).toHaveLength(1);
  });

  it('unwraps standard success envelope and surfaces structured errors on failure', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          success: true,
          data: { id: 'item-1' },
          requestId: 'req_1',
          timestamp: '2026-12-07T00:00:00.000Z',
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json', 'x-request-id': 'req_1' },
        },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const client = createHttpClient('http://localhost:4000/api/v1');
    const data = await client.get<{ id: string }>('/sample');
    expect(data).toEqual({ id: 'item-1' });

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Missing resource' },
          requestId: 'req_2',
          timestamp: '2026-12-07T00:00:00.000Z',
        }),
        {
          status: 404,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );

    await expect(client.get('/missing')).rejects.toMatchObject({
      statusCode: 404,
      code: 'NOT_FOUND',
      requestId: 'req_2',
    });
  });

  it('coordinates concurrent 401 GET requests with a single refresh call', async () => {
    let refreshCount = 0;
    let meCalls = 0;
    let sessionsCalls = 0;

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/auth/refresh') {
        refreshCount += 1;
        return new Response(JSON.stringify({ success: true, data: {} }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      if (url.endsWith('/auth/me')) {
        meCalls += 1;
        if (meCalls === 1) {
          return new Response(
            JSON.stringify({
              success: false,
              error: { code: AUTH_ERROR_CODES.ACCESS_TOKEN_EXPIRED, message: 'Expired' },
              requestId: 'r1',
              timestamp: '2026-12-08T00:00:00.000Z',
            }),
            { status: 401, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({ success: true, data: { id: 'admin-1' }, requestId: 'r2' }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }

      if (url.endsWith('/auth/sessions')) {
        sessionsCalls += 1;
        if (sessionsCalls === 1) {
          return new Response(
            JSON.stringify({
              success: false,
              error: { code: AUTH_ERROR_CODES.ACCESS_TOKEN_EXPIRED, message: 'Expired' },
              requestId: 'r3',
              timestamp: '2026-12-08T00:00:00.000Z',
            }),
            { status: 401, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({ success: true, data: { sessions: [] }, requestId: 'r4' }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }

      return new Response(null, { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);
    const onAuthFailure = vi.fn();

    const client = createHttpClient('/api', {
      enableAuthRefresh: true,
      refreshEndpoint: '/api/auth/refresh',
      onAuthFailure,
    });

    const [me, sessions] = await Promise.all([
      client.get<{ id: string }>('/auth/me'),
      client.get<{ sessions: unknown[] }>('/auth/sessions'),
    ]);

    expect(refreshCount).toBe(1);
    expect(me.id).toBe('admin-1');
    expect(sessions.sessions).toEqual([]);
    expect(onAuthFailure).not.toHaveBeenCalled();
  });

  it('triggers onAuthFailure on revoked session without infinite retry loops', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          success: false,
          error: { code: AUTH_ERROR_CODES.SESSION_REVOKED, message: 'Session revoked' },
          requestId: 'r_revoked',
          timestamp: '2026-12-08T00:00:00.000Z',
        }),
        { status: 401, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    const onAuthFailure = vi.fn();

    const client = createHttpClient('/api', {
      enableAuthRefresh: true,
      refreshEndpoint: '/api/auth/refresh',
      onAuthFailure,
    });

    await expect(client.get('/auth/me')).rejects.toMatchObject({
      code: AUTH_ERROR_CODES.SESSION_REVOKED,
    });

    expect(onAuthFailure).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
