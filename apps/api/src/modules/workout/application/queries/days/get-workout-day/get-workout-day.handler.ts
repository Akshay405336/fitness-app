import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { toWorkoutDayDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_DAY_REPOSITORY,
  type WorkoutDayRepository,
} from '@/modules/workout/domain/repositories/workout-day.repository';

import { GetWorkoutDayQuery } from './get-workout-day.query';
import { type GetWorkoutDayResult } from './get-workout-day.result';

@QueryHandler(GetWorkoutDayQuery)
export class GetWorkoutDayHandler implements IQueryHandler<
  GetWorkoutDayQuery,
  GetWorkoutDayResult
> {
  constructor(
    @Inject(WORKOUT_DAY_REPOSITORY)
    private readonly workoutDays: WorkoutDayRepository,
  ) {}

  async execute(query: GetWorkoutDayQuery): Promise<GetWorkoutDayResult> {
    const entity = await this.workoutDays.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Workout day not found.');
    }
    return toWorkoutDayDetailDto(entity);
  }
}
