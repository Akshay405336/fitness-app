import {
  type CreateWorkoutPackageRequest,
  type ListWorkoutPackagesQuery,
  type PaginatedResponse,
  type UpdateWorkoutPackageRequest,
  type WorkoutPackageDetailDto,
  type WorkoutPackageSummaryDto,
} from '@fitness/contracts';

import { bffClient } from '@/lib/api/client';
import { type QueryParams } from '@/lib/api/query-string';

const BASE = '/admin/workouts/packages';

export const workoutPackagesApi = {
  list: (params: Partial<ListWorkoutPackagesQuery>) =>
    bffClient.get<PaginatedResponse<WorkoutPackageSummaryDto>>(BASE, {
      params: params as QueryParams,
    }),
  getById: (packageId: string) => bffClient.get<WorkoutPackageDetailDto>(`${BASE}/${packageId}`),
  create: (body: CreateWorkoutPackageRequest) =>
    bffClient.post<WorkoutPackageDetailDto>(BASE, body),
  update: (packageId: string, body: UpdateWorkoutPackageRequest) =>
    bffClient.patch<WorkoutPackageDetailDto>(`${BASE}/${packageId}`, body),
  remove: (packageId: string) =>
    bffClient.delete<{ deleted: boolean; id: string }>(`${BASE}/${packageId}`),
};
