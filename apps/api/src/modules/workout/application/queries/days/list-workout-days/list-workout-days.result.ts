import { type PaginationMeta, type WorkoutDaySummaryDto } from '@fitness/contracts';

export interface ListWorkoutDaysResult {
  items: WorkoutDaySummaryDto[];
  meta: PaginationMeta;
}
