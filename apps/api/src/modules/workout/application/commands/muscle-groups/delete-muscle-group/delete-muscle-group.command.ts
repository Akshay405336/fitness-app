import { type AuditActorContext } from '../../../services/master-data-helpers';

export class DeleteMuscleGroupCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
