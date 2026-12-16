import { z } from 'zod';

import { createSortableQuerySchema } from '../common/pagination.js';
import { nutrientUnitSchema } from './nutrition-enums.contract.js';

export const foodIdParamsSchema = z.object({
  id: z.string().uuid('Invalid food identifier.'),
});

export const foodNutrientValueInputSchema = z.object({
  nutrientId: z.string().uuid('Invalid nutrient identifier.'),
  value: z.coerce
    .number()
    .min(0, 'Nutritional value cannot be negative.')
    .max(1000000, 'Nutritional value is too large.'),
});
export type FoodNutrientValueInput = z.infer<typeof foodNutrientValueInputSchema>;

const uniqueNutrientValuesSchema = z
  .array(foodNutrientValueInputSchema)
  .refine(
    (items) => new Set(items.map((item) => item.nutrientId)).size === items.length,
    'Each nutrient can appear only once per food item.',
  );

export const createFoodRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Food name is required.')
    .max(160, 'Food name must be at most 160 characters.'),
  baseQuantityGrams: z.coerce
    .number()
    .gt(0, 'Quantity in grams must be greater than 0.')
    .max(100000, 'Quantity in grams is too large.')
    .default(100),
  description: z.string().trim().max(2000).nullish(),
  nutrientValues: uniqueNutrientValuesSchema.default([]),
});
export type CreateFoodRequest = z.infer<typeof createFoodRequestSchema>;

export const updateFoodRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Food name is required.')
      .max(160, 'Food name must be at most 160 characters.')
      .optional(),
    baseQuantityGrams: z.coerce
      .number()
      .gt(0, 'Quantity in grams must be greater than 0.')
      .max(100000, 'Quantity in grams is too large.')
      .optional(),
    description: z.string().trim().max(2000).nullish(),
    nutrientValues: uniqueNutrientValuesSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided.',
  });
export type UpdateFoodRequest = z.infer<typeof updateFoodRequestSchema>;

export const foodNutrientValueDtoSchema = z.object({
  id: z.string().uuid(),
  nutrientId: z.string().uuid(),
  nutrientCode: z.string(),
  nutrientName: z.string(),
  unit: nutrientUnitSchema,
  value: z.number(),
});
export type FoodNutrientValueDto = z.infer<typeof foodNutrientValueDtoSchema>;

export const foodDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  baseQuantityGrams: z.number(),
  description: z.string().nullable(),
  nutrientValues: z.array(foodNutrientValueDtoSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type FoodDto = z.infer<typeof foodDtoSchema>;

export const listFoodsQuerySchema = createSortableQuerySchema(
  ['name', 'baseQuantityGrams', 'createdAt', 'updatedAt'] as const,
  'updatedAt',
);
export type ListFoodsQuery = z.infer<typeof listFoodsQuerySchema>;

export function calculateScaledNutrientValue(
  storedValue: number,
  selectedQuantityGrams: number,
  baseQuantityGrams: number,
): number {
  if (!Number.isFinite(baseQuantityGrams) || baseQuantityGrams <= 0) {
    return 0;
  }
  return (storedValue * selectedQuantityGrams) / baseQuantityGrams;
}
