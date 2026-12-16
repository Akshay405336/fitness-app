import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toWorkoutPackageSummaryDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_PACKAGE_REPOSITORY,
  type WorkoutPackageRepository,
} from '@/modules/workout/domain/repositories/workout-package.repository';

import { ListPackagesQuery } from './list-packages.query';
import { type ListPackagesResult } from './list-packages.result';

const ALLOWED_SORTS = ['name', 'createdAt', 'updatedAt'] as const;

@QueryHandler(ListPackagesQuery)
export class ListPackagesHandler implements IQueryHandler<ListPackagesQuery, ListPackagesResult> {
  constructor(
    @Inject(WORKOUT_PACKAGE_REPOSITORY)
    private readonly packages: WorkoutPackageRepository,
  ) {}

  async execute(query: ListPackagesQuery): Promise<ListPackagesResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'updatedAt');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'desc');

    const { items, total } = await this.packages.list({
      page,
      limit,
      search: query.input.search,
      sortBy,
      sortOrder,
    });

    return createPaginatedResult(items.map(toWorkoutPackageSummaryDto), page, limit, total);
  }
}
