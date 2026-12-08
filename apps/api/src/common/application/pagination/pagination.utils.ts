import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  type PaginationMeta,
  type SortDirection,
} from '@fitness/contracts';

import { type PaginatedResult } from './pagination.types';

export function normalizePagination(
  page?: number,
  limit?: number,
): {
  page: number;
  limit: number;
  offset: number;
} {
  const safePage =
    Number.isFinite(page) && (page ?? 0) >= 1 ? Math.floor(page as number) : DEFAULT_PAGE;
  const rawLimit =
    Number.isFinite(limit) && (limit ?? 0) >= 1 ? Math.floor(limit as number) : DEFAULT_PAGE_LIMIT;
  const safeLimit = Math.min(rawLimit, MAX_PAGE_LIMIT);

  return {
    page: safePage,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  };
}

export function buildPaginationMeta(page: number, limit: number, total: number): PaginationMeta {
  const safeTotal = Math.max(0, Math.floor(total));
  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / limit);

  return {
    page,
    limit,
    total: safeTotal,
    totalPages,
    hasNextPage: totalPages > 0 && page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
  };
}

export function createPaginatedResult<TItem>(
  items: TItem[],
  page: number,
  limit: number,
  total: number,
): PaginatedResult<TItem> {
  return {
    items,
    meta: buildPaginationMeta(page, limit, total),
  };
}

export function resolveAllowedSortField<TField extends string>(
  requestedField: string | undefined,
  allowedFields: readonly TField[],
  fallbackField: TField,
): TField {
  if (!requestedField) {
    return fallbackField;
  }
  return (allowedFields as readonly string[]).includes(requestedField)
    ? (requestedField as TField)
    : fallbackField;
}

export function resolveSortDirection(direction?: string): SortDirection {
  return direction === 'asc' ? 'asc' : 'desc';
}
