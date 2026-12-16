import { type WorkoutWeekDaySlotInput } from '@fitness/contracts';

import { type AuditActorContext } from '../../../services/master-data-helpers';

export class CreateWorkoutWeekCommand {
  constructor(
    public readonly input: {
      name: string;
      days: WorkoutWeekDaySlotInput[];
      actor: AuditActorContext;
    },
  ) {}
}
