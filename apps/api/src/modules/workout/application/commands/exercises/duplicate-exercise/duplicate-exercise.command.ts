import { type AuditActorContext } from '../../../services/master-data-helpers';

export class DuplicateExerciseCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
