import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toWorkoutCategoryDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_CATEGORY_REPOSITORY,
  type WorkoutCategoryRepository,
} from '@/modules/workout/domain/repositories/workout-category.repository';

import { ListCategoriesQuery } from './list-categories.query';
import { type ListCategoriesResult } from './list-categories.result';

const ALLOWED_SORTS = ['displayOrder', 'name', 'createdAt', 'updatedAt'] as const;

@QueryHandler(ListCategoriesQuery)
export class ListCategoriesHandler implements IQueryHandler<
  ListCategoriesQuery,
  ListCategoriesResult
> {
  constructor(
    @Inject(WORKOUT_CATEGORY_REPOSITORY)
    private readonly categories: WorkoutCategoryRepository,
  ) {}

  async execute(query: ListCategoriesQuery): Promise<ListCategoriesResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'displayOrder');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'asc');

    const { items, total } = await this.categories.list({
      page,
      limit,
      search: query.input.search,
      status: query.input.status,
      sortBy,
      sortOrder,
    });

    return createPaginatedResult(items.map(toWorkoutCategoryDto), page, limit, total);
  }
}
