import { type SortDirection } from '@fitness/contracts';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type MuscleGroupEntity } from '../entities/muscle-group.entity';
import { type BodyRegion, type MasterDataStatus } from '../enums/workout.enums';

export const MUSCLE_GROUP_REPOSITORY = Symbol('MUSCLE_GROUP_REPOSITORY');

export interface ListMuscleGroupsFilter {
  page: number;
  limit: number;
  search?: string;
  status?: MasterDataStatus;
  bodyRegion?: BodyRegion;
  sortBy: 'displayOrder' | 'name' | 'bodyRegion' | 'createdAt' | 'updatedAt';
  sortOrder: SortDirection;
}

export interface MuscleGroupRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<MuscleGroupEntity | null>;
  findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<MuscleGroupEntity[]>;
  existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  existsBySlug(slug: string, excludeId?: string, tx?: DomainTransactionContext): Promise<boolean>;
  list(filter: ListMuscleGroupsFilter): Promise<{ items: MuscleGroupEntity[]; total: number }>;
  save(entity: MuscleGroupEntity, tx?: DomainTransactionContext): Promise<MuscleGroupEntity>;
  delete(id: string, tx?: DomainTransactionContext): Promise<void>;
}
