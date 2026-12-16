import {
  type CreateWorkoutWeekRequest,
  type ListWorkoutWeeksQuery,
  type PaginatedResponse,
  type UpdateWorkoutWeekRequest,
  type WorkoutWeekDetailDto,
  type WorkoutWeekSummaryDto,
} from '@fitness/contracts';

import { bffClient } from '@/lib/api/client';
import { type QueryParams } from '@/lib/api/query-string';

const BASE = '/admin/workouts/weeks';

export const workoutWeeksApi = {
  list: (params: Partial<ListWorkoutWeeksQuery>) =>
    bffClient.get<PaginatedResponse<WorkoutWeekSummaryDto>>(BASE, {
      params: params as QueryParams,
    }),
  getById: (id: string) => bffClient.get<WorkoutWeekDetailDto>(`${BASE}/${id}`),
  create: (body: CreateWorkoutWeekRequest) => bffClient.post<WorkoutWeekDetailDto>(BASE, body),
  update: (id: string, body: UpdateWorkoutWeekRequest) =>
    bffClient.patch<WorkoutWeekDetailDto>(`${BASE}/${id}`, body),
  remove: (id: string) => bffClient.delete<{ deleted: true; id: string }>(`${BASE}/${id}`),
};
