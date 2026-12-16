import { type SortDirection } from '@fitness/contracts';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type WorkoutCategoryEntity } from '../entities/workout-category.entity';
import { type MasterDataStatus } from '../enums/workout.enums';

export const WORKOUT_CATEGORY_REPOSITORY = Symbol('WORKOUT_CATEGORY_REPOSITORY');

export interface ListWorkoutCategoriesFilter {
  page: number;
  limit: number;
  search?: string;
  status?: MasterDataStatus;
  sortBy: 'displayOrder' | 'name' | 'createdAt' | 'updatedAt';
  sortOrder: SortDirection;
}

export interface WorkoutCategoryRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<WorkoutCategoryEntity | null>;
  findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<WorkoutCategoryEntity[]>;
  existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  existsBySlug(slug: string, excludeId?: string, tx?: DomainTransactionContext): Promise<boolean>;
  list(
    filter: ListWorkoutCategoriesFilter,
  ): Promise<{ items: WorkoutCategoryEntity[]; total: number }>;
  save(
    entity: WorkoutCategoryEntity,
    tx?: DomainTransactionContext,
  ): Promise<WorkoutCategoryEntity>;
  delete(id: string, tx?: DomainTransactionContext): Promise<void>;
}
