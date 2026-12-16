import { type NutrientUnit } from '@/modules/nutrition/domain/enums/nutrition.enums';

import { type NutritionAuditActorContext } from '../../../services/nutrition-actor.type';

export class CreateNutrientCommand {
  constructor(
    public readonly input: {
      name: string;
      unit: NutrientUnit;
      description?: string | null;
      actor: NutritionAuditActorContext;
    },
  ) {}
}
