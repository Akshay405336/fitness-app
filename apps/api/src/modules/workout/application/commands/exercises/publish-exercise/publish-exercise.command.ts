import { type AuditActorContext } from '../../../services/master-data-helpers';

export class PublishExerciseCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
