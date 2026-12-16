import { type PaginationMeta, type WorkoutWeekSummaryDto } from '@fitness/contracts';

export interface ListWorkoutWeeksResult {
  items: WorkoutWeekSummaryDto[];
  meta: PaginationMeta;
}
