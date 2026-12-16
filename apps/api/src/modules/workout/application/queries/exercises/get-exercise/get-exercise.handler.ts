import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { toExerciseDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';

import { GetExerciseQuery } from './get-exercise.query';
import { type GetExerciseResult } from './get-exercise.result';

@QueryHandler(GetExerciseQuery)
export class GetExerciseHandler implements IQueryHandler<GetExerciseQuery, GetExerciseResult> {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exercises: ExerciseRepository,
  ) {}

  async execute(query: GetExerciseQuery): Promise<GetExerciseResult> {
    const entity = await this.exercises.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Exercise not found.');
    }
    return toExerciseDetailDto(entity);
  }
}
