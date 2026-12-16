import { type AuditActorContext } from '../../../services/master-data-helpers';

export class CreatePackageCommand {
  constructor(
    public readonly input: {
      name: string;
      description?: string | null;
      coverMediaId?: string | null;
      weekIds: string[];
      actor: AuditActorContext;
    },
  ) {}
}
