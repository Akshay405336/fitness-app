import { ERROR_CODES, revokeSessionParamsSchema } from '@fitness/contracts';
import { type NextRequest, NextResponse } from 'next/server';

import {
  buildNoStoreHeaders,
  proxyAuthenticatedGetOrDelete,
  validateSameOriginRequest,
} from '@/lib/auth/bff-server';

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const csrfError = validateSameOriginRequest(request);
  if (csrfError) {
    return csrfError;
  }

  const rawParams = await context.params;
  const parsed = revokeSessionParamsSchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Invalid session identifier.',
        },
        requestId: request.headers.get('x-request-id') ?? 'invalid-session-id',
        timestamp: new Date().toISOString(),
      },
      { status: 400, headers: buildNoStoreHeaders() },
    );
  }

  return proxyAuthenticatedGetOrDelete(
    request,
    `/admin/auth/sessions/${encodeURIComponent(parsed.data.id)}`,
    'DELETE',
  );
}
