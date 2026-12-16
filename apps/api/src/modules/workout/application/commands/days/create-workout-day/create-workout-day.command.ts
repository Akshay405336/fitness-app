import { type AuditActorContext } from '../../../services/master-data-helpers';

export class CreateWorkoutDayCommand {
  constructor(
    public readonly input: {
      name: string;
      exerciseIds: string[];
      actor: AuditActorContext;
    },
  ) {}
}
