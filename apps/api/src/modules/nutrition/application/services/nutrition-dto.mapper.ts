import { type FoodDto, type NutrientDto } from '@fitness/contracts';

import { type FoodEntity } from '@/modules/nutrition/domain/entities/food.entity';
import { type NutrientEntity } from '@/modules/nutrition/domain/entities/nutrient.entity';

export function toNutrientDto(entity: NutrientEntity): NutrientDto {
  const p = entity.props;
  return {
    id: p.id,
    code: p.code,
    name: p.name,
    unit: p.unit,
    description: p.description,
    referencedFoodCount: p.referencedFoodCount,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function toFoodDto(entity: FoodEntity): FoodDto {
  const p = entity.props;
  return {
    id: p.id,
    name: p.name,
    baseQuantityGrams: p.baseQuantityGrams,
    description: p.description,
    nutrientValues: p.nutrientValues.map((item) => ({
      id: item.id,
      nutrientId: item.nutrientId,
      nutrientCode: item.nutrient.props.code,
      nutrientName: item.nutrient.props.name,
      unit: item.nutrient.props.unit,
      value: item.value,
    })),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}
