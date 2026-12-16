import { type NutritionAuditActorContext } from '../../../services/nutrition-actor.type';

export class DeleteFoodCommand {
  constructor(
    public readonly input: {
      id: string;
      actor: NutritionAuditActorContext;
    },
  ) {}
}
