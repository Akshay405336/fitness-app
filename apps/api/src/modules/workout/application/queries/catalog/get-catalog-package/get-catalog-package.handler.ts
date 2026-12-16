import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { toCatalogWorkoutPackageDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_PACKAGE_REPOSITORY,
  type WorkoutPackageRepository,
} from '@/modules/workout/domain/repositories/workout-package.repository';

import { GetCatalogPackageQuery } from './get-catalog-package.query';
import { type GetCatalogPackageResult } from './get-catalog-package.result';

@QueryHandler(GetCatalogPackageQuery)
export class GetCatalogPackageHandler implements IQueryHandler<
  GetCatalogPackageQuery,
  GetCatalogPackageResult
> {
  constructor(
    @Inject(WORKOUT_PACKAGE_REPOSITORY)
    private readonly packages: WorkoutPackageRepository,
  ) {}

  async execute(query: GetCatalogPackageQuery): Promise<GetCatalogPackageResult> {
    const entity = await this.packages.findPublishedByIdOrSlug(query.idOrSlug);
    if (!entity) {
      throw new ResourceNotFoundException('Published workout package not found.');
    }
    return toCatalogWorkoutPackageDetailDto(entity, query.hasPremiumEntitlement);
  }
}
