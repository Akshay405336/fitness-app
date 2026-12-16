import {
  type CreateFoodRequest,
  type FoodDto,
  type ListFoodsQuery,
  type PaginatedResponse,
  type UpdateFoodRequest,
} from '@fitness/contracts';

import { bffClient } from '@/lib/api/client';
import { type QueryParams } from '@/lib/api/query-string';

const BASE = '/admin/nutrition/foods';

export const foodsApi = {
  list: (params: Partial<ListFoodsQuery>) =>
    bffClient.get<PaginatedResponse<FoodDto>>(BASE, {
      params: params as QueryParams,
    }),
  getById: (id: string) => bffClient.get<FoodDto>(`${BASE}/${id}`),
  create: (body: CreateFoodRequest) => bffClient.post<FoodDto>(BASE, body),
  update: (id: string, body: UpdateFoodRequest) => bffClient.patch<FoodDto>(`${BASE}/${id}`, body),
  remove: (id: string) => bffClient.delete<{ deleted: boolean; id: string }>(`${BASE}/${id}`),
};
