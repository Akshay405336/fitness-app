import { type PaginationMeta, type WorkoutCategoryDto } from '@fitness/contracts';

export interface ListCategoriesResult {
  items: WorkoutCategoryDto[];
  meta: PaginationMeta;
}
