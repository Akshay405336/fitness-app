import {
  buildPaginationMeta,
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
} from '@/common/application/pagination/pagination.utils';

describe('Pagination utilities', () => {
  it('normalizes page, limit, and offset with upper cap', () => {
    expect(normalizePagination(0, 500)).toEqual({ page: 1, limit: 100, offset: 0 });
    expect(normalizePagination(3, 25)).toEqual({ page: 3, limit: 25, offset: 50 });
  });

  it('builds accurate pagination metadata', () => {
    expect(buildPaginationMeta(1, 20, 100)).toEqual({
      page: 1,
      limit: 20,
      total: 100,
      totalPages: 5,
      hasNextPage: true,
      hasPreviousPage: false,
    });

    expect(buildPaginationMeta(5, 20, 100)).toEqual({
      page: 5,
      limit: 20,
      total: 100,
      totalPages: 5,
      hasNextPage: false,
      hasPreviousPage: true,
    });

    expect(buildPaginationMeta(1, 20, 0)).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });

  it('creates paginated results and enforces sort field allowlists', () => {
    const result = createPaginatedResult(['a', 'b'], 1, 20, 2);
    expect(result.items).toEqual(['a', 'b']);
    expect(result.meta.totalPages).toBe(1);

    const allowed = ['createdAt', 'name'] as const;
    expect(resolveAllowedSortField('name', allowed, 'createdAt')).toBe('name');
    expect(resolveAllowedSortField('unsafe_sql_column', allowed, 'createdAt')).toBe('createdAt');
  });
});
