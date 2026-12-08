'use client';

import { type AdminProfile } from '@fitness/contracts';
import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/query-keys';

import { fetchCurrentAdmin } from '../api/auth.api';

export function useCurrentAdmin(initialAdmin?: AdminProfile) {
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: ({ signal }) => fetchCurrentAdmin(signal),
    initialData: initialAdmin,
    staleTime: 60_000,
  });
}
