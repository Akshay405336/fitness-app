import { type SortDirection } from '@fitness/contracts';

import { type MasterDataStatus } from '@/modules/workout/domain/enums/workout.enums';

export class ListCategoriesQuery {
  constructor(
    public readonly input: {
      page?: number;
      limit?: number;
      search?: string;
      status?: MasterDataStatus;
      sortBy?: 'displayOrder' | 'name' | 'createdAt' | 'updatedAt';
      sortOrder?: SortDirection;
    },
  ) {}
}
