'use client';

import {
  type CreateWorkoutWeekRequest,
  type ListWorkoutWeeksQuery,
  type UpdateWorkoutWeekRequest,
} from '@fitness/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getApiErrorMessage } from '@/lib/api/api-error';

import { workoutWeeksApi } from '../api/workout-weeks.api';
import { workoutQueryKeys } from './workout-query-keys';

export function useWorkoutWeeksQuery(params: Partial<ListWorkoutWeeksQuery>) {
  return useQuery({
    queryKey: workoutQueryKeys.workoutWeeksList(params as Record<string, unknown>),
    queryFn: () => workoutWeeksApi.list(params),
  });
}

export function useWorkoutWeekDetailQuery(id: string) {
  return useQuery({
    queryKey: workoutQueryKeys.workoutWeekDetail(id),
    queryFn: () => workoutWeeksApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useWorkoutWeekMutations() {
  const qc = useQueryClient();
  const invalidateAll = (id?: string) => {
    void qc.invalidateQueries({ queryKey: workoutQueryKeys.workoutWeeks() });
    void qc.invalidateQueries({ queryKey: workoutQueryKeys.packages() });
    if (id) {
      void qc.invalidateQueries({ queryKey: workoutQueryKeys.workoutWeekDetail(id) });
    }
  };

  return {
    create: useMutation({
      mutationFn: (body: CreateWorkoutWeekRequest) => workoutWeeksApi.create(body),
      onSuccess: () => {
        toast.success('Workout week created.');
        invalidateAll();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: UpdateWorkoutWeekRequest }) =>
        workoutWeeksApi.update(id, body),
      onSuccess: (_, vars) => {
        toast.success('Workout week updated.');
        invalidateAll(vars.id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: (id: string) => workoutWeeksApi.remove(id),
      onSuccess: (_, id) => {
        toast.success('Workout week deleted.');
        invalidateAll(id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
  };
}
