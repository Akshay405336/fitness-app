import { type MasterDataStatus } from '@/modules/workout/domain/enums/workout.enums';

import { type AuditActorContext } from '../../../services/master-data-helpers';

export class ChangeEquipmentStatusCommand {
  constructor(
    public readonly input: {
      id: string;
      status: MasterDataStatus.ACTIVE | MasterDataStatus.INACTIVE;
      actor: AuditActorContext;
    },
  ) {}
}
