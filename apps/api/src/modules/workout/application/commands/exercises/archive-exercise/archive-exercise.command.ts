import { type AuditActorContext } from '../../../services/master-data-helpers';

export class ArchiveExerciseCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
