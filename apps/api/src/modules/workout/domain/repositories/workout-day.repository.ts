import { type SortDirection } from '@fitness/contracts';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type WorkoutDayEntity } from '../entities/workout-day.entity';

export const WORKOUT_DAY_REPOSITORY = Symbol('WORKOUT_DAY_REPOSITORY');

export interface ListWorkoutDaysFilter {
  page: number;
  limit: number;
  search?: string;
  sortBy: 'name' | 'createdAt' | 'updatedAt';
  sortOrder: SortDirection;
}

export interface WorkoutDayRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<WorkoutDayEntity | null>;
  findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<WorkoutDayEntity[]>;
  existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  list(filter: ListWorkoutDaysFilter): Promise<{ items: WorkoutDayEntity[]; total: number }>;
  save(entity: WorkoutDayEntity, tx?: DomainTransactionContext): Promise<WorkoutDayEntity>;
  delete(id: string, tx?: DomainTransactionContext): Promise<void>;
}
