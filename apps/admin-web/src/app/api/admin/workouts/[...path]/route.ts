import { ERROR_CODES } from '@fitness/contracts';
import { type NextRequest, NextResponse } from 'next/server';

import {
  buildNoStoreHeaders,
  proxyAuthenticatedJson,
  proxyAuthenticatedMultipart,
  proxyAuthenticatedStream,
} from '@/lib/auth/bff-server';

const ALLOWED_TOP_SEGMENTS = new Set([
  'categories',
  'muscle-groups',
  'equipment',
  'media',
  'exercises',
  'days',
  'weeks',
  'packages',
]);

function resolveEndpointPath(
  pathSegments: string[] | undefined,
  search: string,
): { ok: true; endpointPath: string; segments: string[] } | { ok: false; response: NextResponse } {
  const segments = pathSegments ?? [];
  if (
    segments.length === 0 ||
    !ALLOWED_TOP_SEGMENTS.has(segments[0] ?? '') ||
    segments.some((s) => !s || s === '.' || s === '..' || s.includes('\\'))
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: {
            code: ERROR_CODES.NOT_FOUND,
            message: 'Unknown workout endpoint.',
          },
          requestId: 'bff-invalid-path',
          timestamp: new Date().toISOString(),
        },
        { status: 404, headers: buildNoStoreHeaders() },
      ),
    };
  }

  return {
    ok: true,
    segments,
    endpointPath: `/admin/workouts/${segments.map(encodeURIComponent).join('/')}${search}`,
  };
}

async function parseOptionalJsonBody(request: NextRequest): Promise<unknown> {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return undefined;
  }
  const text = await request.text();
  if (!text.trim()) {
    return undefined;
  }
  return JSON.parse(text) as unknown;
}

type RouteContext = { params: Promise<{ path?: string[] }> };

export async function GET(request: NextRequest, context: RouteContext): Promise<Response> {
  const { path } = await context.params;
  const resolved = resolveEndpointPath(path, request.nextUrl.search);
  if (!resolved.ok) return resolved.response;

  if (
    resolved.segments[0] === 'media' &&
    resolved.segments.length === 3 &&
    resolved.segments[2] === 'content'
  ) {
    return proxyAuthenticatedStream(request, resolved.endpointPath);
  }

  return proxyAuthenticatedJson(request, resolved.endpointPath, 'GET');
}

export async function POST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { path } = await context.params;
  const resolved = resolveEndpointPath(path, request.nextUrl.search);
  if (!resolved.ok) return resolved.response;

  if (resolved.segments[0] === 'media' && resolved.segments[1] === 'upload') {
    return proxyAuthenticatedMultipart(request, resolved.endpointPath);
  }

  const body = await parseOptionalJsonBody(request);
  return proxyAuthenticatedJson(request, resolved.endpointPath, 'POST', body);
}

export async function PATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { path } = await context.params;
  const resolved = resolveEndpointPath(path, request.nextUrl.search);
  if (!resolved.ok) return resolved.response;

  const body = await parseOptionalJsonBody(request);
  return proxyAuthenticatedJson(request, resolved.endpointPath, 'PATCH', body);
}

export async function PUT(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { path } = await context.params;
  const resolved = resolveEndpointPath(path, request.nextUrl.search);
  if (!resolved.ok) return resolved.response;

  const body = await parseOptionalJsonBody(request);
  return proxyAuthenticatedJson(request, resolved.endpointPath, 'PUT', body);
}

export async function DELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { path } = await context.params;
  const resolved = resolveEndpointPath(path, request.nextUrl.search);
  if (!resolved.ok) return resolved.response;

  return proxyAuthenticatedJson(request, resolved.endpointPath, 'DELETE');
}
