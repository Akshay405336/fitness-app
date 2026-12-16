import { type AuditActorContext } from '../../../services/master-data-helpers';

export class UpdateWorkoutDayCommand {
  constructor(
    public readonly input: {
      id: string;
      name?: string;
      exerciseIds?: string[];
      actor: AuditActorContext;
    },
  ) {}
}
