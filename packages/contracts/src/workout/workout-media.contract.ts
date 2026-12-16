import { z } from 'zod';

import { createSortableQuerySchema } from '../common/pagination.js';
import { mediaAssetKindSchema, mediaAssetPurposeSchema } from './workout-enums.contract.js';

export const mediaAssetDtoSchema = z.object({
  id: z.string().uuid(),
  storageKey: z.string(),
  provider: z.string(),
  mediaKind: mediaAssetKindSchema,
  purpose: mediaAssetPurposeSchema,
  originalFileName: z.string(),
  mimeType: z.string(),
  fileSizeBytes: z.number().int().nonnegative(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  durationSeconds: z.number().int().positive().nullable(),
  accessUrl: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type MediaAssetDto = z.infer<typeof mediaAssetDtoSchema>;

export const mediaIdParamsSchema = z.object({
  id: z.string().uuid('Invalid media identifier.'),
});

export const uploadMediaBodySchema = z.object({
  purpose: mediaAssetPurposeSchema.default('GENERAL'),
  width: z.coerce.number().int().positive().max(10000).optional(),
  height: z.coerce.number().int().positive().max(10000).optional(),
  durationSeconds: z.coerce.number().int().positive().max(86400).optional(),
});
export type UploadMediaBody = z.infer<typeof uploadMediaBodySchema>;

export const listMediaAssetsQuerySchema = createSortableQuerySchema(
  ['createdAt', 'originalFileName', 'fileSizeBytes'] as const,
  'createdAt',
).extend({
  mediaKind: mediaAssetKindSchema.optional(),
  purpose: mediaAssetPurposeSchema.optional(),
});
export type ListMediaAssetsQuery = z.infer<typeof listMediaAssetsQuerySchema>;
