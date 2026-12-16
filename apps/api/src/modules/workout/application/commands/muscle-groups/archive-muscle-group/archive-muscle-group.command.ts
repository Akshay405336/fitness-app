import { type AuditActorContext } from '../../../services/master-data-helpers';

export class ArchiveMuscleGroupCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
