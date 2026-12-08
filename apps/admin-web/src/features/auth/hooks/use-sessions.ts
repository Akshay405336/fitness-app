'use client';

import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/query-keys';

import { fetchAdminSessions } from '../api/auth.api';

export function useSessions() {
  return useQuery({
    queryKey: queryKeys.auth.sessions(),
    queryFn: ({ signal }) => fetchAdminSessions(signal),
    staleTime: 15_000,
  });
}
