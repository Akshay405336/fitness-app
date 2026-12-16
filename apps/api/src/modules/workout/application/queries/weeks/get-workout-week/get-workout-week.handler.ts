import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { toWorkoutWeekDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_WEEK_REPOSITORY,
  type WorkoutWeekRepository,
} from '@/modules/workout/domain/repositories/workout-week.repository';

import { GetWorkoutWeekQuery } from './get-workout-week.query';
import { type GetWorkoutWeekResult } from './get-workout-week.result';

@QueryHandler(GetWorkoutWeekQuery)
export class GetWorkoutWeekHandler implements IQueryHandler<
  GetWorkoutWeekQuery,
  GetWorkoutWeekResult
> {
  constructor(
    @Inject(WORKOUT_WEEK_REPOSITORY)
    private readonly workoutWeeks: WorkoutWeekRepository,
  ) {}

  async execute(query: GetWorkoutWeekQuery): Promise<GetWorkoutWeekResult> {
    const entity = await this.workoutWeeks.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Workout week not found.');
    }
    return toWorkoutWeekDetailDto(entity);
  }
}
