import { type LivenessResponse, type ReadinessResponse } from '@fitness/contracts';

import { apiClient } from '@/lib/api/client';

export async function fetchLiveness(signal?: AbortSignal): Promise<LivenessResponse> {
  return apiClient.get<LivenessResponse>('/health/live', {
    signal,
    unwrapEnvelope: false,
  });
}

export async function fetchReadiness(signal?: AbortSignal): Promise<ReadinessResponse> {
  return apiClient.get<ReadinessResponse>('/health/ready', {
    signal,
    unwrapEnvelope: false,
  });
}
