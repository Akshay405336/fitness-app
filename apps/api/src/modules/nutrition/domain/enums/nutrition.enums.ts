export const NutrientUnit = {
  G: 'G',
  MG: 'MG',
  MCG: 'MCG',
  KCAL: 'KCAL',
} as const;
export type NutrientUnit = (typeof NutrientUnit)[keyof typeof NutrientUnit];
