// @vitest-environment node

import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  DELETE as workoutsDelete,
  GET as workoutsGet,
  PATCH as workoutsPatch,
  POST as workoutsPost,
  PUT as workoutsPut,
} from '@/app/api/admin/workouts/[...path]/route';
import { NAVIGATION_GROUPS } from '@/config/navigation.config';
import { ROUTES } from '@/config/routes.config';
import {
  formatDurationSeconds,
  formatMinutesAndSeconds,
  slugifyText,
} from '@/features/workout/utils/workout-labels';
import { proxy } from '@/proxy';

describe('Workout Admin Web Integration & BFF Security', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows Exercise Library, Workout Days, Workout Weeks, and Workout Packages in Workout Management sidebar in order', () => {
    const workoutGroup = NAVIGATION_GROUPS.find((g) => g.id === 'workout-management');
    expect(workoutGroup).toBeDefined();

    const visibleHrefs = workoutGroup!.items
      .filter((i) => !i.hidden && i.enabled)
      .map((i) => i.href);
    expect(visibleHrefs).toEqual([
      ROUTES.EXERCISES,
      ROUTES.WORKOUT_DAYS,
      ROUTES.WORKOUT_WEEKS,
      ROUTES.WORKOUT_PACKAGES,
    ]);
  });

  it('protects /workouts/* routes in Next.js proxy middleware when unauthenticated', async () => {
    const req = new NextRequest('http://localhost:3000/workouts/packages', {
      method: 'GET',
    });

    const res = await proxy(req);
    expect(res.status).toBe(307);
    const location = res.headers.get('location') ?? '';
    expect(location).toContain('/login');
    expect(location).toContain(encodeURIComponent('/workouts/packages'));
  });

  it('enforces CSRF origin checks and rejects unknown workout BFF subpaths', async () => {
    const csrfReq = new NextRequest('http://localhost:3000/api/admin/workouts/categories', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'https://evil.example.com',
      },
      body: JSON.stringify({ name: 'Malicious Category' }),
    });
    const csrfRes = await workoutsPost(csrfReq, {
      params: Promise.resolve({ path: ['categories'] }),
    });
    expect(csrfRes.status).toBe(403);

    const unknownReq = new NextRequest('http://localhost:3000/api/admin/workouts/unknown-path', {
      method: 'GET',
    });
    const unknownRes = await workoutsGet(unknownReq, {
      params: Promise.resolve({ path: ['unknown-path'] }),
    });
    expect(unknownRes.status).toBe(404);

    const traversalReq = new NextRequest('http://localhost:3000/api/admin/workouts/categories', {
      method: 'DELETE',
      headers: { origin: 'http://localhost:3000' },
    });
    const traversalRes = await workoutsDelete(traversalReq, {
      params: Promise.resolve({ path: ['categories', '..', 'auth'] }),
    });
    expect(traversalRes.status).toBe(404);
  });

  it('proxies GET, POST, PATCH, PUT, and DELETE /api/admin/workouts/days to NestJS API', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        new Response(JSON.stringify({ success: true, data: [], requestId: 'req-1' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );

    const cookieHeader = 'fitness_admin_access=test-access-token';
    const originHeaders = {
      origin: 'http://localhost:3000',
      cookie: cookieHeader,
      'content-type': 'application/json',
    };

    const getRes = await workoutsGet(
      new NextRequest(
        'http://localhost:3000/api/admin/workouts/days?page=1&limit=20&sortBy=updatedAt&sortOrder=desc',
        { method: 'GET', headers: { cookie: cookieHeader } },
      ),
      { params: Promise.resolve({ path: ['days'] }) },
    );
    expect(getRes.status).toBe(200);
    expect(mockFetch).toHaveBeenLastCalledWith(
      expect.stringContaining(
        '/api/v1/admin/workouts/days?page=1&limit=20&sortBy=updatedAt&sortOrder=desc',
      ),
      expect.objectContaining({ method: 'GET' }),
    );

    const postRes = await workoutsPost(
      new NextRequest('http://localhost:3000/api/admin/workouts/days', {
        method: 'POST',
        headers: originHeaders,
        body: JSON.stringify({ name: 'Day 1', exerciseIds: [] }),
      }),
      { params: Promise.resolve({ path: ['days'] }) },
    );
    expect(postRes.status).toBe(200);
    expect(mockFetch).toHaveBeenLastCalledWith(
      expect.stringContaining('/api/v1/admin/workouts/days'),
      expect.objectContaining({ method: 'POST' }),
    );

    const dayId = '99999999-9999-4999-8999-999999999999';
    const patchRes = await workoutsPatch(
      new NextRequest(`http://localhost:3000/api/admin/workouts/days/${dayId}`, {
        method: 'PATCH',
        headers: originHeaders,
        body: JSON.stringify({ name: 'Day 1 Updated' }),
      }),
      { params: Promise.resolve({ path: ['days', dayId] }) },
    );
    expect(patchRes.status).toBe(200);

    const putRes = await workoutsPut(
      new NextRequest(`http://localhost:3000/api/admin/workouts/days/${dayId}`, {
        method: 'PUT',
        headers: originHeaders,
        body: JSON.stringify({ name: 'Day 1 Replaced' }),
      }),
      { params: Promise.resolve({ path: ['days', dayId] }) },
    );
    expect(putRes.status).toBe(200);

    const delRes = await workoutsDelete(
      new NextRequest(`http://localhost:3000/api/admin/workouts/days/${dayId}`, {
        method: 'DELETE',
        headers: { origin: 'http://localhost:3000', cookie: cookieHeader },
      }),
      { params: Promise.resolve({ path: ['days', dayId] }) },
    );
    expect(delRes.status).toBe(200);

    const weeksRes = await workoutsGet(
      new NextRequest(
        'http://localhost:3000/api/admin/workouts/weeks?page=1&limit=20&sortBy=updatedAt&sortOrder=desc',
        { method: 'GET', headers: { cookie: cookieHeader } },
      ),
      { params: Promise.resolve({ path: ['weeks'] }) },
    );
    expect(weeksRes.status).toBe(200);
    expect(mockFetch).toHaveBeenLastCalledWith(
      expect.stringContaining(
        '/api/v1/admin/workouts/weeks?page=1&limit=20&sortBy=updatedAt&sortOrder=desc',
      ),
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('formats durations and slugs consistently in workout utilities', () => {
    expect(slugifyText('30-Day Full Body Workout!')).toBe('30-day-full-body-workout');
    expect(formatDurationSeconds(45)).toBe('45s');
    expect(formatDurationSeconds(90)).toBe('1m 30s');
    expect(formatDurationSeconds(120)).toBe('2m');
    expect(formatMinutesAndSeconds(0)).toBe('0m 0s');
    expect(formatMinutesAndSeconds(75)).toBe('1m 15s');
  });
});
