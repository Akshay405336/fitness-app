import { type FoodNutrientValueInput } from '@fitness/contracts';

import { type NutritionAuditActorContext } from '../../../services/nutrition-actor.type';

export class UpdateFoodCommand {
  constructor(
    public readonly input: {
      id: string;
      name?: string;
      baseQuantityGrams?: number;
      description?: string | null;
      nutrientValues?: FoodNutrientValueInput[];
      actor: NutritionAuditActorContext;
    },
  ) {}
}
