import { type MasterDataStatus } from '@/modules/workout/domain/enums/workout.enums';

import { type AuditActorContext } from '../../../services/master-data-helpers';

export class CreateEquipmentCommand {
  constructor(
    public readonly input: {
      name: string;
      slug?: string;
      description?: string | null;
      displayOrder: number;
      status: MasterDataStatus;
      actor: AuditActorContext;
    },
  ) {}
}
