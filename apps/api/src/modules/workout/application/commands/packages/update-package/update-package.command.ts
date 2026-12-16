import { type AuditActorContext } from '../../../services/master-data-helpers';

export class UpdatePackageCommand {
  constructor(
    public readonly input: {
      packageId: string;
      name?: string;
      description?: string | null;
      coverMediaId?: string | null;
      weekIds?: string[];
      actor: AuditActorContext;
    },
  ) {}
}
