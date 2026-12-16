import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toNutrientDto } from '@/modules/nutrition/application/services/nutrition-dto.mapper';
import {
  NUTRIENT_REPOSITORY,
  type NutrientRepository,
} from '@/modules/nutrition/domain/repositories/nutrient.repository';

import { ListNutrientsQuery } from './list-nutrients.query';
import { type ListNutrientsResult } from './list-nutrients.result';

const ALLOWED_SORTS = ['name', 'unit', 'createdAt', 'updatedAt'] as const;

@QueryHandler(ListNutrientsQuery)
export class ListNutrientsHandler implements IQueryHandler<
  ListNutrientsQuery,
  ListNutrientsResult
> {
  constructor(
    @Inject(NUTRIENT_REPOSITORY)
    private readonly nutrients: NutrientRepository,
  ) {}

  async execute(query: ListNutrientsQuery): Promise<ListNutrientsResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'updatedAt');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'desc');

    const { items, total } = await this.nutrients.list({
      page,
      limit,
      search: query.input.search,
      sortBy,
      sortOrder,
    });

    return createPaginatedResult(items.map(toNutrientDto), page, limit, total);
  }
}
