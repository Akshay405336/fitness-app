import { type SortDirection } from '@fitness/contracts';

import {
  type BodyRegion,
  type MasterDataStatus,
} from '@/modules/workout/domain/enums/workout.enums';

export class ListMuscleGroupsQuery {
  constructor(
    public readonly input: {
      page?: number;
      limit?: number;
      search?: string;
      status?: MasterDataStatus;
      bodyRegion?: BodyRegion;
      sortBy?: 'displayOrder' | 'name' | 'bodyRegion' | 'createdAt' | 'updatedAt';
      sortOrder?: SortDirection;
    },
  ) {}
}
