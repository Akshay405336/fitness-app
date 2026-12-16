import { type SortDirection } from '@fitness/contracts';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type EquipmentEntity } from '../entities/equipment.entity';
import { type MasterDataStatus } from '../enums/workout.enums';

export const EQUIPMENT_REPOSITORY = Symbol('EQUIPMENT_REPOSITORY');

export interface ListEquipmentFilter {
  page: number;
  limit: number;
  search?: string;
  status?: MasterDataStatus;
  sortBy: 'displayOrder' | 'name' | 'createdAt' | 'updatedAt';
  sortOrder: SortDirection;
}

export interface EquipmentRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<EquipmentEntity | null>;
  findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<EquipmentEntity[]>;
  existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  existsBySlug(slug: string, excludeId?: string, tx?: DomainTransactionContext): Promise<boolean>;
  list(filter: ListEquipmentFilter): Promise<{ items: EquipmentEntity[]; total: number }>;
  save(entity: EquipmentEntity, tx?: DomainTransactionContext): Promise<EquipmentEntity>;
  delete(id: string, tx?: DomainTransactionContext): Promise<void>;
}
