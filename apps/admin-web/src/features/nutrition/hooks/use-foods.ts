'use client';

import {
  type CreateFoodRequest,
  type ListFoodsQuery,
  type UpdateFoodRequest,
} from '@fitness/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getApiErrorMessage } from '@/lib/api/api-error';

import { foodsApi } from '../api/foods.api';
import { nutritionQueryKeys } from './nutrition-query-keys';

export function useFoodsQuery(params: Partial<ListFoodsQuery>) {
  return useQuery({
    queryKey: nutritionQueryKeys.foodsList(params as Record<string, unknown>),
    queryFn: () => foodsApi.list(params),
  });
}

export function useFoodDetailQuery(id: string) {
  return useQuery({
    queryKey: nutritionQueryKeys.foodDetail(id),
    queryFn: () => foodsApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useFoodMutations() {
  const qc = useQueryClient();
  const invalidateAll = (id?: string) => {
    void qc.invalidateQueries({ queryKey: nutritionQueryKeys.foods(), refetchType: 'all' });
    void qc.invalidateQueries({ queryKey: nutritionQueryKeys.nutrients(), refetchType: 'all' });
    if (id) {
      void qc.invalidateQueries({
        queryKey: nutritionQueryKeys.foodDetail(id),
        refetchType: 'all',
      });
    }
  };

  return {
    create: useMutation({
      mutationFn: (body: CreateFoodRequest) => foodsApi.create(body),
      onSuccess: () => {
        toast.success('Food item created.');
        invalidateAll();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: UpdateFoodRequest }) =>
        foodsApi.update(id, body),
      onSuccess: (_, vars) => {
        toast.success('Food item updated.');
        invalidateAll(vars.id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: (id: string) => foodsApi.remove(id),
      onSuccess: (_, id) => {
        toast.success('Food item deleted.');
        invalidateAll(id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
  };
}
