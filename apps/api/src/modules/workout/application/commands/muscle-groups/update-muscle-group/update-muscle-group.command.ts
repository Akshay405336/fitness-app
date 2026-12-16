import {
  type BodyRegion,
  type MasterDataStatus,
} from '@/modules/workout/domain/enums/workout.enums';

import { type AuditActorContext } from '../../../services/master-data-helpers';

export class UpdateMuscleGroupCommand {
  constructor(
    public readonly input: {
      id: string;
      name?: string;
      slug?: string;
      bodyRegion?: BodyRegion;
      description?: string | null;
      displayOrder?: number;
      status?: MasterDataStatus;
      actor: AuditActorContext;
    },
  ) {}
}
