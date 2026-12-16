import { type ExerciseUsagePackageDto, type SortDirection } from '@fitness/contracts';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type ExerciseEntity } from '../entities/exercise.entity';
import {
  type ContentPublishStatus,
  type ExerciseTrackingMode,
  type WorkoutDifficulty,
  type WorkoutLocation,
} from '../enums/workout.enums';

export const EXERCISE_REPOSITORY = Symbol('EXERCISE_REPOSITORY');

export interface ListExercisesFilter {
  page: number;
  limit: number;
  search?: string;
  status?: ContentPublishStatus;
  difficulty?: WorkoutDifficulty;
  trackingMode?: ExerciseTrackingMode;
  location?: WorkoutLocation;
  categoryId?: string;
  muscleGroupId?: string;
  equipmentId?: string;
  bodyweightOnly?: boolean;
  sortBy: 'name' | 'exerciseCode' | 'difficulty' | 'createdAt' | 'updatedAt';
  sortOrder: SortDirection;
}

export interface ExerciseRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<ExerciseEntity | null>;
  findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<ExerciseEntity[]>;
  existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  existsByCodeCaseInsensitive(
    exerciseCode: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  existsBySlug(slug: string, excludeId?: string, tx?: DomainTransactionContext): Promise<boolean>;
  list(filter: ListExercisesFilter): Promise<{ items: ExerciseEntity[]; total: number }>;
  save(entity: ExerciseEntity, tx?: DomainTransactionContext): Promise<ExerciseEntity>;
  delete(id: string, tx?: DomainTransactionContext): Promise<void>;
  findPackageUsages(exerciseId: string): Promise<ExerciseUsagePackageDto[]>;
}
