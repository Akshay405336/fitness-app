import { type NutrientDto, type PaginationMeta } from '@fitness/contracts';

export interface ListNutrientsResult {
  items: NutrientDto[];
  meta: PaginationMeta;
}
