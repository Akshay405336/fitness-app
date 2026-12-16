import { type SortDirection } from '@fitness/contracts';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type WorkoutWeekEntity } from '../entities/workout-week.entity';

export const WORKOUT_WEEK_REPOSITORY = Symbol('WORKOUT_WEEK_REPOSITORY');

export interface ListWorkoutWeeksFilter {
  page: number;
  limit: number;
  search?: string;
  sortBy: 'name' | 'createdAt' | 'updatedAt';
  sortOrder: SortDirection;
}

export interface WorkoutWeekRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<WorkoutWeekEntity | null>;
  findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<WorkoutWeekEntity[]>;
  existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  list(filter: ListWorkoutWeeksFilter): Promise<{ items: WorkoutWeekEntity[]; total: number }>;
  save(entity: WorkoutWeekEntity, tx?: DomainTransactionContext): Promise<WorkoutWeekEntity>;
  delete(id: string, tx?: DomainTransactionContext): Promise<void>;
}
