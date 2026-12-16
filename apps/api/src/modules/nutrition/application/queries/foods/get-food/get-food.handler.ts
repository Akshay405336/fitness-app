import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { toFoodDto } from '@/modules/nutrition/application/services/nutrition-dto.mapper';
import {
  FOOD_REPOSITORY,
  type FoodRepository,
} from '@/modules/nutrition/domain/repositories/food.repository';

import { GetFoodQuery } from './get-food.query';
import { type GetFoodResult } from './get-food.result';

@QueryHandler(GetFoodQuery)
export class GetFoodHandler implements IQueryHandler<GetFoodQuery, GetFoodResult> {
  constructor(
    @Inject(FOOD_REPOSITORY)
    private readonly foods: FoodRepository,
  ) {}

  async execute(query: GetFoodQuery): Promise<GetFoodResult> {
    const entity = await this.foods.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Food item not found.');
    }
    return toFoodDto(entity);
  }
}
