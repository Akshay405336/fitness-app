import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toFoodDto } from '@/modules/nutrition/application/services/nutrition-dto.mapper';
import {
  FOOD_REPOSITORY,
  type FoodRepository,
} from '@/modules/nutrition/domain/repositories/food.repository';

import { ListFoodsQuery } from './list-foods.query';
import { type ListFoodsResult } from './list-foods.result';

const ALLOWED_SORTS = ['name', 'baseQuantityGrams', 'createdAt', 'updatedAt'] as const;

@QueryHandler(ListFoodsQuery)
export class ListFoodsHandler implements IQueryHandler<ListFoodsQuery, ListFoodsResult> {
  constructor(
    @Inject(FOOD_REPOSITORY)
    private readonly foods: FoodRepository,
  ) {}

  async execute(query: ListFoodsQuery): Promise<ListFoodsResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'updatedAt');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'desc');

    const { items, total } = await this.foods.list({
      page,
      limit,
      search: query.input.search,
      sortBy,
      sortOrder,
    });

    return createPaginatedResult(items.map(toFoodDto), page, limit, total);
  }
}
