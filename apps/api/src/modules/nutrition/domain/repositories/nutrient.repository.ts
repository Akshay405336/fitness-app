import { type SortDirection } from '@fitness/contracts';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type NutrientEntity } from '../entities/nutrient.entity';

export const NUTRIENT_REPOSITORY = Symbol('NUTRIENT_REPOSITORY');

export interface ListNutrientsFilter {
  page: number;
  limit: number;
  search?: string;
  sortBy: 'name' | 'unit' | 'createdAt' | 'updatedAt';
  sortOrder: SortDirection;
}

export interface NutrientRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<NutrientEntity | null>;
  findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<NutrientEntity[]>;
  existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  existsByCode(code: string, excludeId?: string, tx?: DomainTransactionContext): Promise<boolean>;
  list(filter: ListNutrientsFilter): Promise<{ items: NutrientEntity[]; total: number }>;
  save(entity: NutrientEntity, tx?: DomainTransactionContext): Promise<NutrientEntity>;
  delete(id: string, tx?: DomainTransactionContext): Promise<void>;
}
