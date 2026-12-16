import {
  type CreateWorkoutDayRequest,
  type ListWorkoutDaysQuery,
  type PaginatedResponse,
  type UpdateWorkoutDayRequest,
  type WorkoutDayDetailDto,
  type WorkoutDaySummaryDto,
} from '@fitness/contracts';

import { bffClient } from '@/lib/api/client';
import { type QueryParams } from '@/lib/api/query-string';

const BASE = '/admin/workouts/days';

export const workoutDaysApi = {
  list: (params: Partial<ListWorkoutDaysQuery>) =>
    bffClient.get<PaginatedResponse<WorkoutDaySummaryDto>>(BASE, {
      params: params as QueryParams,
    }),
  getById: (id: string) => bffClient.get<WorkoutDayDetailDto>(`${BASE}/${id}`),
  create: (body: CreateWorkoutDayRequest) => bffClient.post<WorkoutDayDetailDto>(BASE, body),
  update: (id: string, body: UpdateWorkoutDayRequest) =>
    bffClient.patch<WorkoutDayDetailDto>(`${BASE}/${id}`, body),
  remove: (id: string) => bffClient.delete<{ deleted: true; id: string }>(`${BASE}/${id}`),
};
