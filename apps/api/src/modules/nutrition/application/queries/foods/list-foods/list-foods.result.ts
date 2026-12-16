import { type FoodDto, type PaginationMeta } from '@fitness/contracts';

export interface ListFoodsResult {
  items: FoodDto[];
  meta: PaginationMeta;
}
