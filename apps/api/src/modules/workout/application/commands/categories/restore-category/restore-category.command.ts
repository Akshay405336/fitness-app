import { type AuditActorContext } from '../../../services/master-data-helpers';

export class RestoreCategoryCommand {
  constructor(public readonly input: { id: string; actor: AuditActorContext }) {}
}
