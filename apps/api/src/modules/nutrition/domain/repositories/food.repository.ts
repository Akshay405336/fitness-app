import { type SortDirection } from '@fitness/contracts';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type FoodEntity } from '../entities/food.entity';

export const FOOD_REPOSITORY = Symbol('FOOD_REPOSITORY');

export interface ListFoodsFilter {
  page: number;
  limit: number;
  search?: string;
  sortBy: 'name' | 'baseQuantityGrams' | 'createdAt' | 'updatedAt';
  sortOrder: SortDirection;
}

export interface FoodRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<FoodEntity | null>;
  existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  list(filter: ListFoodsFilter): Promise<{ items: FoodEntity[]; total: number }>;
  save(entity: FoodEntity, tx?: DomainTransactionContext): Promise<FoodEntity>;
  delete(id: string, tx?: DomainTransactionContext): Promise<void>;
}
