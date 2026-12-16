import { type AuditActorContext } from '../../../services/master-data-helpers';

export class DeleteCategoryCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
