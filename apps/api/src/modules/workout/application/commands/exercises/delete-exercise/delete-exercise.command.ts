import { type AuditActorContext } from '../../../services/master-data-helpers';

export class DeleteExerciseCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
