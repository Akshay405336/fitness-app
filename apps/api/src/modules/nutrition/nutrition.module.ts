import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

import { AuthModule } from '@/modules/auth/auth.module';

import { CreateFoodHandler } from './application/commands/foods/create-food/create-food.handler';
import { DeleteFoodHandler } from './application/commands/foods/delete-food/delete-food.handler';
import { UpdateFoodHandler } from './application/commands/foods/update-food/update-food.handler';
import { CreateNutrientHandler } from './application/commands/nutrients/create-nutrient/create-nutrient.handler';
import { DeleteNutrientHandler } from './application/commands/nutrients/delete-nutrient/delete-nutrient.handler';
import { UpdateNutrientHandler } from './application/commands/nutrients/update-nutrient/update-nutrient.handler';
import { NUTRITION_AUDIT_LOG_PORT } from './application/ports/nutrition-audit-log.port';
import { GetFoodHandler } from './application/queries/foods/get-food/get-food.handler';
import { ListFoodsHandler } from './application/queries/foods/list-foods/list-foods.handler';
import { GetNutrientHandler } from './application/queries/nutrients/get-nutrient/get-nutrient.handler';
import { ListNutrientsHandler } from './application/queries/nutrients/list-nutrients/list-nutrients.handler';
import { FOOD_REPOSITORY } from './domain/repositories/food.repository';
import { NUTRIENT_REPOSITORY } from './domain/repositories/nutrient.repository';
import { PrismaNutritionAuditLogAdapter } from './infrastructure/adapters/prisma-nutrition-audit-log.adapter';
import { PrismaFoodRepository } from './infrastructure/persistence/repositories/prisma-food.repository';
import { PrismaNutrientRepository } from './infrastructure/persistence/repositories/prisma-nutrient.repository';
import { AdminFoodsController } from './presentation/controllers/admin-foods.controller';
import { AdminNutrientsController } from './presentation/controllers/admin-nutrients.controller';

const CommandHandlers = [
  CreateNutrientHandler,
  UpdateNutrientHandler,
  DeleteNutrientHandler,
  CreateFoodHandler,
  UpdateFoodHandler,
  DeleteFoodHandler,
];

const QueryHandlers = [ListNutrientsHandler, GetNutrientHandler, ListFoodsHandler, GetFoodHandler];

@Module({
  imports: [CqrsModule, AuthModule],
  controllers: [AdminNutrientsController, AdminFoodsController],
  providers: [
    ...CommandHandlers,
    ...QueryHandlers,
    PrismaNutrientRepository,
    PrismaFoodRepository,
    PrismaNutritionAuditLogAdapter,
    {
      provide: NUTRIENT_REPOSITORY,
      useExisting: PrismaNutrientRepository,
    },
    {
      provide: FOOD_REPOSITORY,
      useExisting: PrismaFoodRepository,
    },
    {
      provide: NUTRITION_AUDIT_LOG_PORT,
      useExisting: PrismaNutritionAuditLogAdapter,
    },
  ],
  exports: [NUTRIENT_REPOSITORY, FOOD_REPOSITORY],
})
export class NutritionModule {}
