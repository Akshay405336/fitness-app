import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { toNutrientDto } from '@/modules/nutrition/application/services/nutrition-dto.mapper';
import {
  NUTRIENT_REPOSITORY,
  type NutrientRepository,
} from '@/modules/nutrition/domain/repositories/nutrient.repository';

import { GetNutrientQuery } from './get-nutrient.query';
import { type GetNutrientResult } from './get-nutrient.result';

@QueryHandler(GetNutrientQuery)
export class GetNutrientHandler implements IQueryHandler<GetNutrientQuery, GetNutrientResult> {
  constructor(
    @Inject(NUTRIENT_REPOSITORY)
    private readonly nutrients: NutrientRepository,
  ) {}

  async execute(query: GetNutrientQuery): Promise<GetNutrientResult> {
    const entity = await this.nutrients.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Nutrient not found.');
    }
    return toNutrientDto(entity);
  }
}
