import { type AuditActorContext } from '../../../services/master-data-helpers';

export class RestoreExerciseCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
