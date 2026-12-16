import { type SortDirection } from '@fitness/contracts';

export class ListPackagesQuery {
  constructor(
    public readonly input: {
      page?: number;
      limit?: number;
      search?: string;
      sortBy?: 'name' | 'createdAt' | 'updatedAt';
      sortOrder?: SortDirection;
    },
  ) {}
}
