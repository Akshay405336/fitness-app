import { type FoodNutrientValueDto, type NutrientUnitDto } from '@fitness/contracts';

export const NUTRIENT_UNIT_LABELS: Record<NutrientUnitDto, string> = {
  G: 'g – Grams',
  MG: 'mg – Milligrams',
  MCG: 'mcg – Micrograms',
  KCAL: 'kcal – Kilocalories',
};

export const NUTRIENT_UNIT_SHORT_LABELS: Record<NutrientUnitDto, string> = {
  G: 'g',
  MG: 'mg',
  MCG: 'mcg',
  KCAL: 'kcal',
};

export function formatNutrientNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function formatNutrientValue(value: number, unit: NutrientUnitDto): string {
  return `${formatNutrientNumber(value)} ${NUTRIENT_UNIT_SHORT_LABELS[unit]}`;
}

export function findFoodNutrientByNutrientId(
  values: FoodNutrientValueDto[],
  nutrientId: string | undefined,
  fallbackCode?: string,
): FoodNutrientValueDto | undefined {
  if (nutrientId) {
    const byId = values.find((item) => item.nutrientId === nutrientId);
    if (byId) return byId;
  }
  if (fallbackCode) {
    return values.find((item) => item.nutrientCode === fallbackCode);
  }
  return undefined;
}
