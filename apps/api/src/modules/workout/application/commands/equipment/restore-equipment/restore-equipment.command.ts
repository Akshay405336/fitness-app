import { type AuditActorContext } from '../../../services/master-data-helpers';

export class RestoreEquipmentCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
