'use client';

import {
  type CreateWorkoutDayRequest,
  type ListWorkoutDaysQuery,
  type UpdateWorkoutDayRequest,
} from '@fitness/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getApiErrorMessage } from '@/lib/api/api-error';

import { workoutDaysApi } from '../api/workout-days.api';
import { workoutQueryKeys } from './workout-query-keys';

export function useWorkoutDaysQuery(params: Partial<ListWorkoutDaysQuery>) {
  return useQuery({
    queryKey: workoutQueryKeys.workoutDaysList(params as Record<string, unknown>),
    queryFn: () => workoutDaysApi.list(params),
  });
}

export function useWorkoutDayDetailQuery(id: string) {
  return useQuery({
    queryKey: workoutQueryKeys.workoutDayDetail(id),
    queryFn: () => workoutDaysApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useWorkoutDayMutations() {
  const qc = useQueryClient();
  const invalidateAll = (id?: string) => {
    void qc.invalidateQueries({ queryKey: workoutQueryKeys.workoutDays() });
    void qc.invalidateQueries({ queryKey: workoutQueryKeys.workoutWeeks() });
    void qc.invalidateQueries({ queryKey: workoutQueryKeys.packages() });
    if (id) {
      void qc.invalidateQueries({ queryKey: workoutQueryKeys.workoutDayDetail(id) });
    }
  };

  return {
    create: useMutation({
      mutationFn: (body: CreateWorkoutDayRequest) => workoutDaysApi.create(body),
      onSuccess: () => {
        toast.success('Workout day created.');
        invalidateAll();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: UpdateWorkoutDayRequest }) =>
        workoutDaysApi.update(id, body),
      onSuccess: (_, vars) => {
        toast.success('Workout day updated.');
        invalidateAll(vars.id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: (id: string) => workoutDaysApi.remove(id),
      onSuccess: (_, id) => {
        toast.success('Workout day deleted.');
        invalidateAll(id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
  };
}
