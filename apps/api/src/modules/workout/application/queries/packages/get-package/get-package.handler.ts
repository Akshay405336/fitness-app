import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { toWorkoutPackageDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_PACKAGE_REPOSITORY,
  type WorkoutPackageRepository,
} from '@/modules/workout/domain/repositories/workout-package.repository';

import { GetPackageQuery } from './get-package.query';
import { type GetPackageResult } from './get-package.result';

@QueryHandler(GetPackageQuery)
export class GetPackageHandler implements IQueryHandler<GetPackageQuery, GetPackageResult> {
  constructor(
    @Inject(WORKOUT_PACKAGE_REPOSITORY)
    private readonly packages: WorkoutPackageRepository,
  ) {}

  async execute(query: GetPackageQuery): Promise<GetPackageResult> {
    const entity = await this.packages.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Workout package not found.');
    }
    return toWorkoutPackageDetailDto(entity);
  }
}
