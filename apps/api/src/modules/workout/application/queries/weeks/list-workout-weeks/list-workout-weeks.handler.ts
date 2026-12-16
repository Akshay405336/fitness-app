import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toWorkoutWeekSummaryDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_WEEK_REPOSITORY,
  type WorkoutWeekRepository,
} from '@/modules/workout/domain/repositories/workout-week.repository';

import { ListWorkoutWeeksQuery } from './list-workout-weeks.query';
import { type ListWorkoutWeeksResult } from './list-workout-weeks.result';

const ALLOWED_SORTS = ['name', 'createdAt', 'updatedAt'] as const;

@QueryHandler(ListWorkoutWeeksQuery)
export class ListWorkoutWeeksHandler implements IQueryHandler<
  ListWorkoutWeeksQuery,
  ListWorkoutWeeksResult
> {
  constructor(
    @Inject(WORKOUT_WEEK_REPOSITORY)
    private readonly workoutWeeks: WorkoutWeekRepository,
  ) {}

  async execute(query: ListWorkoutWeeksQuery): Promise<ListWorkoutWeeksResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'updatedAt');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'desc');

    const { items, total } = await this.workoutWeeks.list({
      page,
      limit,
      search: query.input.search,
      sortBy,
      sortOrder,
    });

    return createPaginatedResult(items.map(toWorkoutWeekSummaryDto), page, limit, total);
  }
}
