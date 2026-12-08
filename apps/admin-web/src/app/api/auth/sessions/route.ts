import { type NextRequest, type NextResponse } from 'next/server';

import { proxyAuthenticatedGetOrDelete } from '@/lib/auth/bff-server';

export async function GET(request: NextRequest): Promise<NextResponse> {
  return proxyAuthenticatedGetOrDelete(request, '/admin/auth/sessions', 'GET');
}
