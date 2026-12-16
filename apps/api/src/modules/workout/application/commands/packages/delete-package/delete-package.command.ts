import { type AuditActorContext } from '../../../services/master-data-helpers';

export class DeletePackageCommand {
  constructor(
    public readonly input: {
      packageId: string;
      actor: AuditActorContext;
    },
  ) {}
}
