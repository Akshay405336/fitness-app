import { type MasterDataStatus } from '@/modules/workout/domain/enums/workout.enums';

import { type AuditActorContext } from '../../../services/master-data-helpers';

export class UpdateEquipmentCommand {
  constructor(
    public readonly input: {
      id: string;
      name?: string;
      slug?: string;
      description?: string | null;
      displayOrder?: number;
      status?: MasterDataStatus;
      actor: AuditActorContext;
    },
  ) {}
}
