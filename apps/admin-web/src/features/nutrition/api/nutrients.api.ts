import {
  type CreateNutrientRequest,
  type ListNutrientsQuery,
  type NutrientDto,
  type PaginatedResponse,
  type UpdateNutrientRequest,
} from '@fitness/contracts';

import { bffClient } from '@/lib/api/client';
import { type QueryParams } from '@/lib/api/query-string';

const BASE = '/admin/nutrition/nutrients';

export const nutrientsApi = {
  list: (params: Partial<ListNutrientsQuery>) =>
    bffClient.get<PaginatedResponse<NutrientDto>>(BASE, {
      params: params as QueryParams,
    }),
  getById: (id: string) => bffClient.get<NutrientDto>(`${BASE}/${id}`),
  create: (body: CreateNutrientRequest) => bffClient.post<NutrientDto>(BASE, body),
  update: (id: string, body: UpdateNutrientRequest) =>
    bffClient.patch<NutrientDto>(`${BASE}/${id}`, body),
  remove: (id: string) => bffClient.delete<{ deleted: boolean; id: string }>(`${BASE}/${id}`),
};
