import { type AuditActorContext } from '../../../services/master-data-helpers';

export class DeleteWorkoutDayCommand {
  constructor(
    public readonly input: {
      id: string;
      actor: AuditActorContext;
    },
  ) {}
}
