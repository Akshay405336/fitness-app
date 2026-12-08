import { getPublicEnv, getServerEnv } from '@/config/env.schema';

import { createHttpClient } from './client';

export function createServerApiClient() {
  const serverEnv = getServerEnv();
  const publicEnv = getPublicEnv();
  const baseUrl = serverEnv.API_INTERNAL_URL ?? publicEnv.NEXT_PUBLIC_API_BASE_URL;

  return createHttpClient(baseUrl);
}
