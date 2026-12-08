'use client';

import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/query-keys';

import { fetchLiveness, fetchReadiness } from '../api/health.api';

export function useSystemHealth() {
  const livenessQuery = useQuery({
    queryKey: queryKeys.health.liveness(),
    queryFn: ({ signal }) => fetchLiveness(signal),
    refetchInterval: 30_000,
  });

  const readinessQuery = useQuery({
    queryKey: queryKeys.health.readiness(),
    queryFn: ({ signal }) => fetchReadiness(signal),
    refetchInterval: 30_000,
  });

  return {
    liveness: livenessQuery,
    readiness: readinessQuery,
  };
}
