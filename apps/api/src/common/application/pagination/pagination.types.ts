import { type PaginationMeta, type SortDirection } from '@fitness/contracts';

export interface PaginationParams {
  page: number;
  limit: number;
  search?: string;
  sortBy?: string;
  sortOrder: SortDirection;
}

export interface PaginatedResult<TItem> {
  items: TItem[];
  meta: PaginationMeta;
}
