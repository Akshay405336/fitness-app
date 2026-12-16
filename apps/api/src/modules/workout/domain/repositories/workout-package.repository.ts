import { type SortDirection } from '@fitness/contracts';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type WorkoutPackageEntity } from '../entities/workout-package.entity';
import {
  type PackageAccessType,
  type WorkoutDifficulty,
  type WorkoutGoal,
  type WorkoutLocation,
} from '../enums/workout.enums';

export const WORKOUT_PACKAGE_REPOSITORY = Symbol('WORKOUT_PACKAGE_REPOSITORY');

export interface ListWorkoutPackagesFilter {
  page: number;
  limit: number;
  search?: string;
  sortBy: 'name' | 'createdAt' | 'updatedAt';
  sortOrder: SortDirection;
}

export interface ListCatalogPackagesFilter {
  page: number;
  limit: number;
  search?: string;
  goal?: WorkoutGoal;
  difficulty?: WorkoutDifficulty;
  accessType?: PackageAccessType;
  location?: WorkoutLocation;
  categoryId?: string;
  isFeatured?: boolean;
  sortBy: 'title' | 'durationDays' | 'publishedAt';
  sortOrder: SortDirection;
}

export interface WorkoutPackageRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<WorkoutPackageEntity | null>;
  findPublishedByIdOrSlug(idOrSlug: string): Promise<WorkoutPackageEntity | null>;
  existsByNameCaseInsensitive(
    name: string,
    excludePackageId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  existsByCodeCaseInsensitive(
    packageCode: string,
    excludePackageId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  existsBySlug(
    slug: string,
    excludePackageId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  list(
    filter: ListWorkoutPackagesFilter,
  ): Promise<{ items: WorkoutPackageEntity[]; total: number }>;
  listPublishedCatalog(
    filter: ListCatalogPackagesFilter,
  ): Promise<{ items: WorkoutPackageEntity[]; total: number }>;
  save(entity: WorkoutPackageEntity, tx?: DomainTransactionContext): Promise<WorkoutPackageEntity>;
  delete(id: string, tx?: DomainTransactionContext): Promise<void>;
}
