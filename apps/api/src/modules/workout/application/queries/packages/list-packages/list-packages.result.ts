import { type PaginationMeta, type WorkoutPackageSummaryDto } from '@fitness/contracts';

export interface ListPackagesResult {
  items: WorkoutPackageSummaryDto[];
  meta: PaginationMeta;
}
