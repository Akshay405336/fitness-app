'use client';

import {
  type CreateNutrientRequest,
  type ListNutrientsQuery,
  type UpdateNutrientRequest,
} from '@fitness/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getApiErrorMessage } from '@/lib/api/api-error';

import { nutrientsApi } from '../api/nutrients.api';
import { nutritionQueryKeys } from './nutrition-query-keys';

export function useNutrientsQuery(params: Partial<ListNutrientsQuery>) {
  return useQuery({
    queryKey: nutritionQueryKeys.nutrientsList(params as Record<string, unknown>),
    queryFn: () => nutrientsApi.list(params),
  });
}

export function useNutrientDetailQuery(id: string) {
  return useQuery({
    queryKey: nutritionQueryKeys.nutrientDetail(id),
    queryFn: () => nutrientsApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useNutrientMutations() {
  const qc = useQueryClient();
  const invalidateAll = (id?: string) => {
    void qc.invalidateQueries({ queryKey: nutritionQueryKeys.nutrients(), refetchType: 'all' });
    void qc.invalidateQueries({ queryKey: nutritionQueryKeys.foods(), refetchType: 'all' });
    if (id) {
      void qc.invalidateQueries({
        queryKey: nutritionQueryKeys.nutrientDetail(id),
        refetchType: 'all',
      });
    }
  };

  return {
    create: useMutation({
      mutationFn: (body: CreateNutrientRequest) => nutrientsApi.create(body),
      onSuccess: () => {
        toast.success('Nutrient created.');
        invalidateAll();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: UpdateNutrientRequest }) =>
        nutrientsApi.update(id, body),
      onSuccess: (_, vars) => {
        toast.success('Nutrient updated.');
        invalidateAll(vars.id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: (id: string) => nutrientsApi.remove(id),
      onSuccess: (_, id) => {
        toast.success('Nutrient deleted.');
        invalidateAll(id);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    }),
  };
}
