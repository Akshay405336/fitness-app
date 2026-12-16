import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { toWorkoutCategoryDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_CATEGORY_REPOSITORY,
  type WorkoutCategoryRepository,
} from '@/modules/workout/domain/repositories/workout-category.repository';

import { GetCategoryQuery } from './get-category.query';
import { type GetCategoryResult } from './get-category.result';

@QueryHandler(GetCategoryQuery)
export class GetCategoryHandler implements IQueryHandler<GetCategoryQuery, GetCategoryResult> {
  constructor(
    @Inject(WORKOUT_CATEGORY_REPOSITORY)
    private readonly categories: WorkoutCategoryRepository,
  ) {}

  async execute(query: GetCategoryQuery): Promise<GetCategoryResult> {
    const entity = await this.categories.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Workout category not found.');
    }
    return toWorkoutCategoryDto(entity);
  }
}
