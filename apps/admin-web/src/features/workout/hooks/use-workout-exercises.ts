'use client';

import {
  type CreateExerciseRequest,
  type ListExercisesQuery,
  type UpdateExerciseRequest,
} from '@fitness/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getApiErrorMessage } from '@/lib/api/api-error';

import { workoutExercisesApi } from '../api/workout-exercises.api';
import { workoutQueryKeys } from './workout-query-keys';

export function useExercisesQuery(params: Partial<ListExercisesQuery>) {
  return useQuery({
    queryKey: workoutQueryKeys.exercisesList(params as Record<string, unknown>),
    queryFn: () => workoutExercisesApi.list(params),
  });
}

export function useExerciseDetailQuery(id: string) {
  return useQuery({
    queryKey: workoutQueryKeys.exerciseDetail(id),
    queryFn: () => workoutExercisesApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useExerciseUsageQuery(id: string) {
  return useQuery({
    queryKey: workoutQueryKeys.exerciseUsage(id),
    queryFn: () => workoutExercisesApi.getUsage(id),
    enabled: Boolean(id),
  });
}

export function useExerciseMutations() {
  const qc = useQueryClient();
  const invalidateAll = (id?: string) => {
    void qc.invalidateQueries({ queryKey: workoutQueryKeys.exercises() });
    void qc.invalidateQueries({ queryKey: workoutQueryKeys.workoutDays() });
    void qc.invalidateQueries({ queryKey: workoutQueryKeys.workoutWeeks() });
    void qc.invalidateQueries({ queryKey: workoutQueryKeys.packages() });
    if (id) {
      void qc.invalidateQueries({ queryKey: workoutQueryKeys.exerciseDetail(id) });
      void qc.invalidateQueries({ queryKey: workoutQueryKeys.exerciseUsage(id) });
    }
  };

  return {
    create: useMutation({
      mutationFn: (body: CreateExerciseRequest) => workoutExercisesApi.create(body),
      onSuccess: () => {
        toast.success('Exercise created.');
        invalidateAll();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: UpdateExerciseRequest }) =>
        workoutExercisesApi.update(id, body),
      onSuccess: (_, vars) => {
        toast.success('Exercise updated.');
        invalidateAll(vars.id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    publish: useMutation({
      mutationFn: (id: string) => workoutExercisesApi.publish(id),
      onSuccess: (_, id) => {
        toast.success('Exercise published.');
        invalidateAll(id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    unpublish: useMutation({
      mutationFn: (id: string) => workoutExercisesApi.unpublish(id),
      onSuccess: (_, id) => {
        toast.success('Exercise moved to draft.');
        invalidateAll(id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    archive: useMutation({
      mutationFn: (id: string) => workoutExercisesApi.archive(id),
      onSuccess: (_, id) => {
        toast.success('Exercise archived.');
        invalidateAll(id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    restore: useMutation({
      mutationFn: (id: string) => workoutExercisesApi.restore(id),
      onSuccess: (_, id) => {
        toast.success('Exercise restored to draft.');
        invalidateAll(id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    duplicate: useMutation({
      mutationFn: (id: string) => workoutExercisesApi.duplicate(id),
      onSuccess: () => {
        toast.success('Exercise duplicated.');
        invalidateAll();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: (id: string) => workoutExercisesApi.remove(id),
      onSuccess: () => {
        toast.success('Exercise deleted.');
        invalidateAll();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
  };
}
