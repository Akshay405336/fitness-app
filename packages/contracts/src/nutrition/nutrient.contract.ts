import { z } from 'zod';

import { createSortableQuerySchema } from '../common/pagination.js';
import { nutrientUnitSchema } from './nutrition-enums.contract.js';

export const nutrientIdParamsSchema = z.object({
  id: z.string().uuid('Invalid nutrient identifier.'),
});

export const createNutrientRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nutrient name is required.')
    .max(120, 'Nutrient name must be at most 120 characters.'),
  unit: nutrientUnitSchema,
  description: z.string().trim().max(2000).nullish(),
});
export type CreateNutrientRequest = z.infer<typeof createNutrientRequestSchema>;

export const updateNutrientRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Nutrient name is required.')
      .max(120, 'Nutrient name must be at most 120 characters.')
      .optional(),
    unit: nutrientUnitSchema.optional(),
    description: z.string().trim().max(2000).nullish(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided.',
  });
export type UpdateNutrientRequest = z.infer<typeof updateNutrientRequestSchema>;

export const nutrientDtoSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  unit: nutrientUnitSchema,
  description: z.string().nullable(),
  referencedFoodCount: z.number().int().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type NutrientDto = z.infer<typeof nutrientDtoSchema>;

export const listNutrientsQuerySchema = createSortableQuerySchema(
  ['name', 'unit', 'createdAt', 'updatedAt'] as const,
  'updatedAt',
);
export type ListNutrientsQuery = z.infer<typeof listNutrientsQuerySchema>;
