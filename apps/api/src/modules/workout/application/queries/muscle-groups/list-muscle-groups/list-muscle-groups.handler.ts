import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toMuscleGroupDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  MUSCLE_GROUP_REPOSITORY,
  type MuscleGroupRepository,
} from '@/modules/workout/domain/repositories/muscle-group.repository';

import { ListMuscleGroupsQuery } from './list-muscle-groups.query';
import { type ListMuscleGroupsResult } from './list-muscle-groups.result';

const ALLOWED_SORTS = ['displayOrder', 'name', 'bodyRegion', 'createdAt', 'updatedAt'] as const;

@QueryHandler(ListMuscleGroupsQuery)
export class ListMuscleGroupsHandler implements IQueryHandler<
  ListMuscleGroupsQuery,
  ListMuscleGroupsResult
> {
  constructor(
    @Inject(MUSCLE_GROUP_REPOSITORY)
    private readonly muscleGroups: MuscleGroupRepository,
  ) {}

  async execute(query: ListMuscleGroupsQuery): Promise<ListMuscleGroupsResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'displayOrder');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'asc');

    const { items, total } = await this.muscleGroups.list({
      page,
      limit,
      search: query.input.search,
      status: query.input.status,
      bodyRegion: query.input.bodyRegion,
      sortBy,
      sortOrder,
    });

    return createPaginatedResult(items.map(toMuscleGroupDto), page, limit, total);
  }
}
