import { type WorkoutWeekDaySlotInput } from '@fitness/contracts';

import { type AuditActorContext } from '../../../services/master-data-helpers';

export class UpdateWorkoutWeekCommand {
  constructor(
    public readonly input: {
      id: string;
      name?: string;
      days?: WorkoutWeekDaySlotInput[];
      actor: AuditActorContext;
    },
  ) {}
}
