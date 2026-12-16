export const nutritionQueryKeys = {
  all: ['nutrition'] as const,
  nutrients: () => [...nutritionQueryKeys.all, 'nutrients'] as const,
  nutrientsList: (params: Record<string, unknown>) =>
    [...nutritionQueryKeys.nutrients(), 'list', params] as const,
  nutrientDetail: (id: string) => [...nutritionQueryKeys.nutrients(), 'detail', id] as const,
  foods: () => [...nutritionQueryKeys.all, 'foods'] as const,
  foodsList: (params: Record<string, unknown>) =>
    [...nutritionQueryKeys.foods(), 'list', params] as const,
  foodDetail: (id: string) => [...nutritionQueryKeys.foods(), 'detail', id] as const,
};
