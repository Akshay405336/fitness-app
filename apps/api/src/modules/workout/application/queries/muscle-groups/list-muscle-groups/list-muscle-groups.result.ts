import { type MuscleGroupDto, type PaginationMeta } from '@fitness/contracts';

export interface ListMuscleGroupsResult {
  items: MuscleGroupDto[];
  meta: PaginationMeta;
}
