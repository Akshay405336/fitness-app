import {
  createFoodRequestSchema,
  foodIdParamsSchema,
  listFoodsQuerySchema,
  updateFoodRequestSchema,
} from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class FoodIdParamsDto extends createZodDto(foodIdParamsSchema) {}

export class CreateFoodRequestDto extends createZodDto(createFoodRequestSchema) {}

export class UpdateFoodRequestDto extends createZodDto(updateFoodRequestSchema) {}

export class ListFoodsQueryDto extends createZodDto(listFoodsQuerySchema) {}
