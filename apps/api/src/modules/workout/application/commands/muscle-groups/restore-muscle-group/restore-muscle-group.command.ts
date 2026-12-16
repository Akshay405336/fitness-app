import { type AuditActorContext } from '../../../services/master-data-helpers';

export class RestoreMuscleGroupCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
