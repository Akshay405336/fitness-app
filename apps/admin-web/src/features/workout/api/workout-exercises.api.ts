import {
  type CreateExerciseRequest,
  type ExerciseDetailDto,
  type ExerciseSummaryDto,
  type ExerciseUsagePackageDto,
  type ListExercisesQuery,
  type MediaAssetDto,
  type MediaAssetPurposeDto,
  type PaginatedResponse,
  type UpdateExerciseRequest,
} from '@fitness/contracts';

import { parseApiError } from '@/lib/api/api-error';
import { bffClient } from '@/lib/api/client';
import { type QueryParams } from '@/lib/api/query-string';

const BASE = '/admin/workouts';

export async function uploadWorkoutMedia(params: {
  file: File;
  purpose: MediaAssetPurposeDto;
  durationSeconds?: number;
}): Promise<MediaAssetDto> {
  const formData = new FormData();
  formData.append('file', params.file);
  formData.append('purpose', params.purpose);
  if (params.durationSeconds !== undefined) {
    formData.append('durationSeconds', String(params.durationSeconds));
  }

  const response = await fetch(`/api${BASE}/media/upload`, {
    method: 'POST',
    credentials: 'same-origin',
    body: formData,
  });

  const payload = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    throw parseApiError(response.status, payload, response.headers.get('x-request-id'));
  }

  if (
    typeof payload === 'object' &&
    payload !== null &&
    'success' in payload &&
    (payload as { success: unknown }).success === true &&
    'data' in payload
  ) {
    return (payload as { data: MediaAssetDto }).data;
  }

  throw parseApiError(response.status, payload);
}

export const workoutExercisesApi = {
  list: (params: Partial<ListExercisesQuery>) =>
    bffClient.get<PaginatedResponse<ExerciseSummaryDto>>(`${BASE}/exercises`, {
      params: params as QueryParams,
    }),
  getById: (id: string) => bffClient.get<ExerciseDetailDto>(`${BASE}/exercises/${id}`),
  getUsage: (id: string) =>
    bffClient.get<{ exerciseId: string; packages: ExerciseUsagePackageDto[] }>(
      `${BASE}/exercises/${id}/usage`,
    ),
  create: (body: CreateExerciseRequest) =>
    bffClient.post<ExerciseDetailDto>(`${BASE}/exercises`, body),
  update: (id: string, body: UpdateExerciseRequest) =>
    bffClient.patch<ExerciseDetailDto>(`${BASE}/exercises/${id}`, body),
  publish: (id: string) => bffClient.post<ExerciseDetailDto>(`${BASE}/exercises/${id}/publish`),
  unpublish: (id: string) => bffClient.post<ExerciseDetailDto>(`${BASE}/exercises/${id}/unpublish`),
  archive: (id: string) => bffClient.post<ExerciseDetailDto>(`${BASE}/exercises/${id}/archive`),
  restore: (id: string) => bffClient.post<ExerciseDetailDto>(`${BASE}/exercises/${id}/restore`),
  duplicate: (id: string) => bffClient.post<ExerciseDetailDto>(`${BASE}/exercises/${id}/duplicate`),
  remove: (id: string) =>
    bffClient.delete<{ deleted: true; id: string }>(`${BASE}/exercises/${id}`),
};
