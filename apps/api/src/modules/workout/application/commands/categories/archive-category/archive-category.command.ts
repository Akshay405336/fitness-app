import { type AuditActorContext } from '../../../services/master-data-helpers';

export class ArchiveCategoryCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
