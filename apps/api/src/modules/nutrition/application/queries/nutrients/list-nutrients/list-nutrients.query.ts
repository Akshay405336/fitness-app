import { type SortDirection } from '@fitness/contracts';

export class ListNutrientsQuery {
  constructor(
    public readonly input: {
      page?: number;
      limit?: number;
      search?: string;
      sortBy?: 'name' | 'unit' | 'createdAt' | 'updatedAt';
      sortOrder?: SortDirection;
    },
  ) {}
}
