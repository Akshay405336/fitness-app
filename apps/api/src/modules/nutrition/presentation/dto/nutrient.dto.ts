import {
  createNutrientRequestSchema,
  listNutrientsQuerySchema,
  nutrientIdParamsSchema,
  updateNutrientRequestSchema,
} from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class NutrientIdParamsDto extends createZodDto(nutrientIdParamsSchema) {}

export class CreateNutrientRequestDto extends createZodDto(createNutrientRequestSchema) {}

export class UpdateNutrientRequestDto extends createZodDto(updateNutrientRequestSchema) {}

export class ListNutrientsQueryDto extends createZodDto(listNutrientsQuerySchema) {}
