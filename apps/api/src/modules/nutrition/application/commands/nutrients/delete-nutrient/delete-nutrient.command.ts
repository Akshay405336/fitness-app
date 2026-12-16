import { type NutritionAuditActorContext } from '../../../services/nutrition-actor.type';

export class DeleteNutrientCommand {
  constructor(
    public readonly input: {
      id: string;
      actor: NutritionAuditActorContext;
    },
  ) {}
}
