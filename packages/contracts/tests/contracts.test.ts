import { describe, expect, it } from 'vitest';

import {
  createSortableQuerySchema,
  DEFAULT_PAGE,
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  paginationQuerySchema,
} from '../src/index.js';

describe('@fitness/contracts pagination schemas', () => {
  it('applies default pagination values', () => {
    const parsed = paginationQuerySchema.parse({});
    expect(parsed.page).toBe(DEFAULT_PAGE);
    expect(parsed.limit).toBe(DEFAULT_PAGE_LIMIT);
    expect(parsed.sortOrder).toBe('desc');
  });

  it('rejects limits above MAX_PAGE_LIMIT', () => {
    const result = paginationQuerySchema.safeParse({ limit: MAX_PAGE_LIMIT + 1 });
    expect(result.success).toBe(false);
  });

  it('restricts sortable fields to allowlist', () => {
    const querySchema = createSortableQuerySchema(['createdAt', 'name'] as const);
    expect(querySchema.parse({ sortBy: 'name' }).sortBy).toBe('name');
    expect(querySchema.safeParse({ sortBy: 'passwordHash' }).success).toBe(false);
  });
});
