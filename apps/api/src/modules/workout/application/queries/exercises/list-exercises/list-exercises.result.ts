import { type ExerciseSummaryDto, type PaginationMeta } from '@fitness/contracts';

export interface ListExercisesResult {
  items: ExerciseSummaryDto[];
  meta: PaginationMeta;
}
