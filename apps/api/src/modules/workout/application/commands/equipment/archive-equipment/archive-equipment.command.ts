import { type AuditActorContext } from '../../../services/master-data-helpers';

export class ArchiveEquipmentCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
