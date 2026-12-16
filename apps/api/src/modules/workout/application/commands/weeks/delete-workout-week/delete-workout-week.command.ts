import { type AuditActorContext } from '../../../services/master-data-helpers';

export class DeleteWorkoutWeekCommand {
  constructor(
    public readonly input: {
      id: string;
      actor: AuditActorContext;
    },
  ) {}
}
