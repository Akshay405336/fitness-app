import { type AuditActorContext } from '../../../services/master-data-helpers';

export class SetExerciseAlternativesCommand {
  constructor(
    public readonly input: {
      exerciseId: string;
      alternatives: Array<{
        alternativeExerciseId: string;
        displayOrder: number;
        note?: string | null;
      }>;
      actor: AuditActorContext;
    },
  ) {}
}
