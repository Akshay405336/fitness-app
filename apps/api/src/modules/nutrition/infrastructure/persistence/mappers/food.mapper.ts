import { type Food, type FoodNutrientValue, type Nutrient } from '@/generated/prisma/client';
import { FoodEntity } from '@/modules/nutrition/domain/entities/food.entity';

import { mapNutrientFromPrisma } from './nutrient.mapper';

export type PrismaFoodWithNutrients = Food & {
  nutrientValues: Array<
    FoodNutrientValue & {
      nutrient: Nutrient;
    }
  >;
};

export function mapFoodFromPrisma(row: PrismaFoodWithNutrients): FoodEntity {
  return FoodEntity.rehydrate({
    id: row.id,
    name: row.name,
    baseQuantityGrams: Number(row.baseQuantityGrams),
    description: row.description,
    nutrientValues: row.nutrientValues
      .slice()
      .sort((a, b) => a.nutrient.name.localeCompare(b.nutrient.name))
      .map((item) => ({
        id: item.id,
        nutrientId: item.nutrientId,
        value: Number(item.value),
        nutrient: mapNutrientFromPrisma(item.nutrient),
      })),
    createdByAdminId: row.createdByAdminId,
    updatedByAdminId: row.updatedByAdminId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
