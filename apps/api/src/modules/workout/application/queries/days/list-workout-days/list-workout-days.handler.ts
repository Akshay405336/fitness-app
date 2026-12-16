import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toWorkoutDaySummaryDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_DAY_REPOSITORY,
  type WorkoutDayRepository,
} from '@/modules/workout/domain/repositories/workout-day.repository';

import { ListWorkoutDaysQuery } from './list-workout-days.query';
import { type ListWorkoutDaysResult } from './list-workout-days.result';

const ALLOWED_SORTS = ['name', 'createdAt', 'updatedAt'] as const;

@QueryHandler(ListWorkoutDaysQuery)
export class ListWorkoutDaysHandler implements IQueryHandler<
  ListWorkoutDaysQuery,
  ListWorkoutDaysResult
> {
  constructor(
    @Inject(WORKOUT_DAY_REPOSITORY)
    private readonly workoutDays: WorkoutDayRepository,
  ) {}

  async execute(query: ListWorkoutDaysQuery): Promise<ListWorkoutDaysResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'updatedAt');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'desc');

    const { items, total } = await this.workoutDays.list({
      page,
      limit,
      search: query.input.search,
      sortBy,
      sortOrder,
    });

    return createPaginatedResult(items.map(toWorkoutDaySummaryDto), page, limit, total);
  }
}
