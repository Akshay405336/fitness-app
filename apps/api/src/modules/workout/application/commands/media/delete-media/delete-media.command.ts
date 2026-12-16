import { type AuditActorContext } from '../../../services/master-data-helpers';

export class DeleteMediaCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
