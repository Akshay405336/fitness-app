import { type AuditActorContext } from '../../../services/master-data-helpers';

export class UnpublishExerciseCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
