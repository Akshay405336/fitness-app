import { z } from 'zod';

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 100;

export const sortDirectionSchema = z.enum(['asc', 'desc']);
export type SortDirection = z.infer<typeof sortDirectionSchema>;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  search: z.string().trim().max(200).optional(),
  sortBy: z.string().trim().min(1).max(64).optional(),
  sortOrder: sortDirectionSchema.default('desc'),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function createSortableQuerySchema<TSortField extends readonly [string, ...string[]]>(
  allowedSortFields: TSortField,
  defaultSortField: TSortField[number] = allowedSortFields[0],
) {
  return paginationQuerySchema.extend({
    sortBy: z.enum(allowedSortFields).default(defaultSortField),
  });
}

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

export type PaginationMeta = z.infer<typeof paginationMetaSchema>;

export interface PaginatedResponse<TItem> {
  success: true;
  data: TItem[];
  meta: PaginationMeta;
  requestId: string;
  timestamp?: string;
}

export const paginatedResponseSchema = <TItem extends z.ZodTypeAny>(itemSchema: TItem) =>
  z.object({
    success: z.literal(true),
    data: z.array(itemSchema),
    meta: paginationMetaSchema,
    requestId: z.string(),
    timestamp: z.string().optional(),
  });
