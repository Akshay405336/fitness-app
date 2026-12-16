import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';

import { GetExerciseUsageQuery } from './get-exercise-usage.query';
import { type GetExerciseUsageResult } from './get-exercise-usage.result';

@QueryHandler(GetExerciseUsageQuery)
export class GetExerciseUsageHandler implements IQueryHandler<
  GetExerciseUsageQuery,
  GetExerciseUsageResult
> {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exercises: ExerciseRepository,
  ) {}

  async execute(query: GetExerciseUsageQuery): Promise<GetExerciseUsageResult> {
    const existing = await this.exercises.findById(query.id);
    if (!existing) {
      throw new ResourceNotFoundException('Exercise not found.');
    }
    const packages = await this.exercises.findPackageUsages(existing.id);
    return { exerciseId: existing.id, packages };
  }
}
