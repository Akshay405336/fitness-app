'use client';

import {
  type CreateWorkoutPackageRequest,
  type ListWorkoutPackagesQuery,
  type UpdateWorkoutPackageRequest,
} from '@fitness/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getApiErrorMessage } from '@/lib/api/api-error';

import { workoutPackagesApi } from '../api/workout-packages.api';
import { workoutQueryKeys } from './workout-query-keys';

export function useWorkoutPackagesQuery(params: Partial<ListWorkoutPackagesQuery>) {
  return useQuery({
    queryKey: workoutQueryKeys.packagesList(params as Record<string, unknown>),
    queryFn: () => workoutPackagesApi.list(params),
  });
}

export function useWorkoutPackageDetailQuery(packageId: string) {
  return useQuery({
    queryKey: workoutQueryKeys.packageDetail(packageId),
    queryFn: () => workoutPackagesApi.getById(packageId),
    enabled: Boolean(packageId),
  });
}

export function useWorkoutPackageMutations(packageId?: string) {
  const qc = useQueryClient();

  const invalidate = (id?: string) => {
    const targetId = id ?? packageId;
    void qc.invalidateQueries({ queryKey: workoutQueryKeys.packages() });
    if (targetId) {
      void qc.invalidateQueries({ queryKey: workoutQueryKeys.packageDetail(targetId) });
    }
  };

  return {
    create: useMutation({
      mutationFn: (body: CreateWorkoutPackageRequest) => workoutPackagesApi.create(body),
      onSuccess: () => {
        toast.success('Workout package created.');
        invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: UpdateWorkoutPackageRequest }) =>
        workoutPackagesApi.update(id, body),
      onSuccess: (_, vars) => {
        toast.success('Workout package updated.');
        invalidate(vars.id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: (id: string) => workoutPackagesApi.remove(id),
      onSuccess: (_, id) => {
        toast.success('Workout package deleted.');
        invalidate(id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
  };
}
