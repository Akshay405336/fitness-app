import { type SortDirection } from '@fitness/contracts';

export class ListFoodsQuery {
  constructor(
    public readonly input: {
      page?: number;
      limit?: number;
      search?: string;
      sortBy?: 'name' | 'baseQuantityGrams' | 'createdAt' | 'updatedAt';
      sortOrder?: SortDirection;
    },
  ) {}
}
