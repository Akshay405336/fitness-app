import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toCatalogWorkoutPackageSummaryDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_PACKAGE_REPOSITORY,
  type WorkoutPackageRepository,
} from '@/modules/workout/domain/repositories/workout-package.repository';

import { ListCatalogPackagesQuery } from './list-catalog-packages.query';
import { type ListCatalogPackagesResult } from './list-catalog-packages.result';

const ALLOWED_SORTS = ['title', 'durationDays', 'publishedAt'] as const;

@QueryHandler(ListCatalogPackagesQuery)
export class ListCatalogPackagesHandler implements IQueryHandler<
  ListCatalogPackagesQuery,
  ListCatalogPackagesResult
> {
  constructor(
    @Inject(WORKOUT_PACKAGE_REPOSITORY)
    private readonly packages: WorkoutPackageRepository,
  ) {}

  async execute(query: ListCatalogPackagesQuery): Promise<ListCatalogPackagesResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'publishedAt');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'desc');

    const { items, total } = await this.packages.listPublishedCatalog({
      page,
      limit,
      search: query.input.search,
      goal: query.input.goal,
      difficulty: query.input.difficulty,
      accessType: query.input.accessType,
      location: query.input.location,
      categoryId: query.input.categoryId,
      isFeatured: query.input.isFeatured,
      sortBy,
      sortOrder,
    });

    const entitled = Boolean(query.input.hasPremiumEntitlement);

    return createPaginatedResult(
      items.map((item) => toCatalogWorkoutPackageSummaryDto(item, entitled)),
      page,
      limit,
      total,
    );
  }
}
