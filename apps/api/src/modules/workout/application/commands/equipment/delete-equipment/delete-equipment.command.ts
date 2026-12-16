import { type AuditActorContext } from '../../../services/master-data-helpers';

export class DeleteEquipmentCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
