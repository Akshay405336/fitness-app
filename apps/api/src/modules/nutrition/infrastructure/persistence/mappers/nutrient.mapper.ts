import { type Nutrient } from '@/generated/prisma/client';
import { NutrientEntity } from '@/modules/nutrition/domain/entities/nutrient.entity';
import { type NutrientUnit } from '@/modules/nutrition/domain/enums/nutrition.enums';

export type PrismaNutrientWithCount = Nutrient & {
  _count?: {
    foodValues?: number;
  };
};

export function mapNutrientFromPrisma(row: PrismaNutrientWithCount): NutrientEntity {
  return NutrientEntity.rehydrate({
    id: row.id,
    code: row.code,
    name: row.name,
    unit: row.unit as NutrientUnit,
    description: row.description,
    referencedFoodCount: row._count?.foodValues ?? 0,
    createdByAdminId: row.createdByAdminId,
    updatedByAdminId: row.updatedByAdminId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
