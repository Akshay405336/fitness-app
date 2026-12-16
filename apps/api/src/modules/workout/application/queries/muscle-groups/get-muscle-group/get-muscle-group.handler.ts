import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { toMuscleGroupDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  MUSCLE_GROUP_REPOSITORY,
  type MuscleGroupRepository,
} from '@/modules/workout/domain/repositories/muscle-group.repository';

import { GetMuscleGroupQuery } from './get-muscle-group.query';
import { type GetMuscleGroupResult } from './get-muscle-group.result';

@QueryHandler(GetMuscleGroupQuery)
export class GetMuscleGroupHandler implements IQueryHandler<
  GetMuscleGroupQuery,
  GetMuscleGroupResult
> {
  constructor(
    @Inject(MUSCLE_GROUP_REPOSITORY)
    private readonly muscleGroups: MuscleGroupRepository,
  ) {}

  async execute(query: GetMuscleGroupQuery): Promise<GetMuscleGroupResult> {
    const entity = await this.muscleGroups.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Muscle group not found.');
    }
    return toMuscleGroupDto(entity);
  }
}
