import { type CatalogWorkoutPackageSummary, type PaginationMeta } from '@fitness/contracts';

export interface ListCatalogPackagesResult {
  items: CatalogWorkoutPackageSummary[];
  meta: PaginationMeta;
}
