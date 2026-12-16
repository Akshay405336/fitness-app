import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toExerciseSummaryDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';

import { ListExercisesQuery } from './list-exercises.query';
import { type ListExercisesResult } from './list-exercises.result';

const ALLOWED_SORTS = ['name', 'exerciseCode', 'difficulty', 'createdAt', 'updatedAt'] as const;

@QueryHandler(ListExercisesQuery)
export class ListExercisesHandler implements IQueryHandler<
  ListExercisesQuery,
  ListExercisesResult
> {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exercises: ExerciseRepository,
  ) {}

  async execute(query: ListExercisesQuery): Promise<ListExercisesResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'updatedAt');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'desc');

    const { items, total } = await this.exercises.list({
      page,
      limit,
      search: query.input.search,
      status: query.input.status,
      difficulty: query.input.difficulty,
      trackingMode: query.input.trackingMode,
      location: query.input.location,
      categoryId: query.input.categoryId,
      muscleGroupId: query.input.muscleGroupId,
      equipmentId: query.input.equipmentId,
      bodyweightOnly: query.input.bodyweightOnly,
      sortBy,
      sortOrder,
    });

    return createPaginatedResult(items.map(toExerciseSummaryDto), page, limit, total);
  }
}
