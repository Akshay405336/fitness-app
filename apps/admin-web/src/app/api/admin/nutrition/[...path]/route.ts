import { ERROR_CODES } from '@fitness/contracts';
import { type NextRequest, NextResponse } from 'next/server';

import { buildNoStoreHeaders, proxyAuthenticatedJson } from '@/lib/auth/bff-server';

const ALLOWED_TOP_SEGMENTS = new Set(['nutrients', 'foods']);

function resolveEndpointPath(
  pathSegments: string[] | undefined,
  search: string,
): { ok: true; endpointPath: string } | { ok: false; response: NextResponse } {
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
            message: 'Unknown nutrition endpoint.',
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
    endpointPath: `/admin/nutrition/${segments.map(encodeURIComponent).join('/')}${search}`,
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

  return proxyAuthenticatedJson(request, resolved.endpointPath, 'GET');
}

export async function POST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { path } = await context.params;
  const resolved = resolveEndpointPath(path, request.nextUrl.search);
  if (!resolved.ok) return resolved.response;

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
