import { type FoodNutrientValueInput } from '@fitness/contracts';

import { type NutritionAuditActorContext } from '../../../services/nutrition-actor.type';

export class CreateFoodCommand {
  constructor(
    public readonly input: {
      name: string;
      baseQuantityGrams: number;
      description?: string | null;
      nutrientValues: FoodNutrientValueInput[];
      actor: NutritionAuditActorContext;
    },
  ) {}
}
