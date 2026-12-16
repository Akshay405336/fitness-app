'use client';

import {
  type ChangeMasterStatusRequest,
  type CreateEquipmentRequest,
  type CreateMuscleGroupRequest,
  type CreateWorkoutCategoryRequest,
  type ListEquipmentQuery,
  type ListMuscleGroupsQuery,
  type ListWorkoutCategoriesQuery,
  type UpdateEquipmentRequest,
  type UpdateMuscleGroupRequest,
  type UpdateWorkoutCategoryRequest,
} from '@fitness/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getApiErrorMessage } from '@/lib/api/api-error';

import { workoutMasterApi } from '../api/workout-master.api';
import { workoutQueryKeys } from './workout-query-keys';

export function useWorkoutCategoriesQuery(params: Partial<ListWorkoutCategoriesQuery>) {
  return useQuery({
    queryKey: workoutQueryKeys.categoriesList(params as Record<string, unknown>),
    queryFn: () => workoutMasterApi.listCategories(params),
  });
}

export function useMuscleGroupsQuery(params: Partial<ListMuscleGroupsQuery>) {
  return useQuery({
    queryKey: workoutQueryKeys.muscleGroupsList(params as Record<string, unknown>),
    queryFn: () => workoutMasterApi.listMuscleGroups(params),
  });
}

export function useEquipmentQuery(params: Partial<ListEquipmentQuery>) {
  return useQuery({
    queryKey: workoutQueryKeys.equipmentList(params as Record<string, unknown>),
    queryFn: () => workoutMasterApi.listEquipment(params),
  });
}

export function useCategoryMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: workoutQueryKeys.categories() });

  return {
    create: useMutation({
      mutationFn: (body: CreateWorkoutCategoryRequest) => workoutMasterApi.createCategory(body),
      onSuccess: () => {
        toast.success('Workout category created.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: UpdateWorkoutCategoryRequest }) =>
        workoutMasterApi.updateCategory(id, body),
      onSuccess: () => {
        toast.success('Workout category updated.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    changeStatus: useMutation({
      mutationFn: ({ id, body }: { id: string; body: ChangeMasterStatusRequest }) =>
        workoutMasterApi.changeCategoryStatus(id, body),
      onSuccess: () => {
        toast.success('Category status updated.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    archive: useMutation({
      mutationFn: (id: string) => workoutMasterApi.archiveCategory(id),
      onSuccess: () => {
        toast.success('Category archived.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    restore: useMutation({
      mutationFn: (id: string) => workoutMasterApi.restoreCategory(id),
      onSuccess: () => {
        toast.success('Category restored.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: (id: string) => workoutMasterApi.deleteCategory(id),
      onSuccess: () => {
        toast.success('Category deleted.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
  };
}

export function useMuscleGroupMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: workoutQueryKeys.muscleGroups() });

  return {
    create: useMutation({
      mutationFn: (body: CreateMuscleGroupRequest) => workoutMasterApi.createMuscleGroup(body),
      onSuccess: () => {
        toast.success('Muscle group created.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: UpdateMuscleGroupRequest }) =>
        workoutMasterApi.updateMuscleGroup(id, body),
      onSuccess: () => {
        toast.success('Muscle group updated.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    changeStatus: useMutation({
      mutationFn: ({ id, body }: { id: string; body: ChangeMasterStatusRequest }) =>
        workoutMasterApi.changeMuscleGroupStatus(id, body),
      onSuccess: () => {
        toast.success('Muscle group status updated.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    archive: useMutation({
      mutationFn: (id: string) => workoutMasterApi.archiveMuscleGroup(id),
      onSuccess: () => {
        toast.success('Muscle group archived.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    restore: useMutation({
      mutationFn: (id: string) => workoutMasterApi.restoreMuscleGroup(id),
      onSuccess: () => {
        toast.success('Muscle group restored.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: (id: string) => workoutMasterApi.deleteMuscleGroup(id),
      onSuccess: () => {
        toast.success('Muscle group deleted.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
  };
}

export function useEquipmentMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: workoutQueryKeys.equipment() });

  return {
    create: useMutation({
      mutationFn: (body: CreateEquipmentRequest) => workoutMasterApi.createEquipment(body),
      onSuccess: () => {
        toast.success('Equipment item created.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: UpdateEquipmentRequest }) =>
        workoutMasterApi.updateEquipment(id, body),
      onSuccess: () => {
        toast.success('Equipment item updated.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    changeStatus: useMutation({
      mutationFn: ({ id, body }: { id: string; body: ChangeMasterStatusRequest }) =>
        workoutMasterApi.changeEquipmentStatus(id, body),
      onSuccess: () => {
        toast.success('Equipment status updated.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    archive: useMutation({
      mutationFn: (id: string) => workoutMasterApi.archiveEquipment(id),
      onSuccess: () => {
        toast.success('Equipment item archived.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    restore: useMutation({
      mutationFn: (id: string) => workoutMasterApi.restoreEquipment(id),
      onSuccess: () => {
        toast.success('Equipment item restored.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: (id: string) => workoutMasterApi.deleteEquipment(id),
      onSuccess: () => {
        toast.success('Equipment item deleted.');
        void invalidate();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
  };
}
