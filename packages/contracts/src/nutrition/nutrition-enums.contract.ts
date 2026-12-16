import { z } from 'zod';

export const NUTRITION_ERROR_CODES = {
  NUTRIENT_NAME_CONFLICT: 'NUTRIENT_NAME_CONFLICT',
  NUTRIENT_IN_USE: 'NUTRIENT_IN_USE',
  FOOD_NAME_CONFLICT: 'FOOD_NAME_CONFLICT',
} as const;

export type NutritionErrorCode = (typeof NUTRITION_ERROR_CODES)[keyof typeof NUTRITION_ERROR_CODES];

export const CORE_NUTRIENT_CODES = {
  CALORIES: 'CALORIES',
  PROTEIN: 'PROTEIN',
  CARBOHYDRATES: 'CARBOHYDRATES',
  FAT: 'FAT',
  FIBER: 'FIBER',
} as const;

export const nutrientUnitSchema = z.enum(['G', 'MG', 'MCG', 'KCAL']);
export type NutrientUnitDto = z.infer<typeof nutrientUnitSchema>;
