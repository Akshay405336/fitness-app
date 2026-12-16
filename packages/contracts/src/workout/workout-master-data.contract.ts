import { z } from 'zod';

import { createSortableQuerySchema } from '../common/pagination.js';
import { bodyRegionSchema, masterDataStatusSchema, slugPattern } from './workout-enums.contract.js';

const optionalDescription = z
  .string()
  .trim()
  .max(2000, 'Description must be at most 2000 characters.')
  .nullish();

const optionalSlug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(slugPattern, 'Slug must contain lowercase letters, numbers, and hyphens only.')
  .min(2)
  .max(140)
  .optional();

export const workoutMasterIdParamsSchema = z.object({
  id: z.string().uuid('Invalid identifier.'),
});

// =============================================================================
// WORKOUT CATEGORIES
// =============================================================================

export const workoutCategoryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  displayOrder: z.number().int(),
  status: masterDataStatusSchema,
  archivedAt: z.string().datetime().nullable(),
  exerciseCount: z.number().int().min(0),
  packageCount: z.number().int().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkoutCategoryDto = z.infer<typeof workoutCategoryDtoSchema>;

export const createWorkoutCategoryRequestSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
  slug: optionalSlug,
  description: optionalDescription,
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
});
export type CreateWorkoutCategoryRequest = z.infer<typeof createWorkoutCategoryRequestSchema>;

export const updateWorkoutCategoryRequestSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120).optional(),
    slug: optionalSlug,
    description: optionalDescription,
    displayOrder: z.coerce.number().int().min(0).max(9999).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update.',
  });
export type UpdateWorkoutCategoryRequest = z.infer<typeof updateWorkoutCategoryRequestSchema>;

export const listWorkoutCategoriesQuerySchema = createSortableQuerySchema(
  ['displayOrder', 'name', 'createdAt', 'updatedAt'] as const,
  'displayOrder',
).extend({
  status: masterDataStatusSchema.optional(),
});
export type ListWorkoutCategoriesQuery = z.infer<typeof listWorkoutCategoriesQuerySchema>;

// =============================================================================
// MUSCLE GROUPS
// =============================================================================

export const muscleGroupDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  bodyRegion: bodyRegionSchema,
  description: z.string().nullable(),
  displayOrder: z.number().int(),
  status: masterDataStatusSchema,
  archivedAt: z.string().datetime().nullable(),
  exerciseCount: z.number().int().min(0),
  packageCount: z.number().int().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type MuscleGroupDto = z.infer<typeof muscleGroupDtoSchema>;

export const createMuscleGroupRequestSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
  slug: optionalSlug,
  bodyRegion: bodyRegionSchema,
  description: optionalDescription,
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
});
export type CreateMuscleGroupRequest = z.infer<typeof createMuscleGroupRequestSchema>;

export const updateMuscleGroupRequestSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120).optional(),
    slug: optionalSlug,
    bodyRegion: bodyRegionSchema.optional(),
    description: optionalDescription,
    displayOrder: z.coerce.number().int().min(0).max(9999).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update.',
  });
export type UpdateMuscleGroupRequest = z.infer<typeof updateMuscleGroupRequestSchema>;

export const listMuscleGroupsQuerySchema = createSortableQuerySchema(
  ['displayOrder', 'name', 'bodyRegion', 'createdAt', 'updatedAt'] as const,
  'displayOrder',
).extend({
  status: masterDataStatusSchema.optional(),
  bodyRegion: bodyRegionSchema.optional(),
});
export type ListMuscleGroupsQuery = z.infer<typeof listMuscleGroupsQuerySchema>;

// =============================================================================
// EQUIPMENT
// =============================================================================

export const equipmentDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  displayOrder: z.number().int(),
  status: masterDataStatusSchema,
  archivedAt: z.string().datetime().nullable(),
  exerciseCount: z.number().int().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type EquipmentDto = z.infer<typeof equipmentDtoSchema>;

export const createEquipmentRequestSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
  slug: optionalSlug,
  description: optionalDescription,
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
});
export type CreateEquipmentRequest = z.infer<typeof createEquipmentRequestSchema>;

export const updateEquipmentRequestSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120).optional(),
    slug: optionalSlug,
    description: optionalDescription,
    displayOrder: z.coerce.number().int().min(0).max(9999).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update.',
  });
export type UpdateEquipmentRequest = z.infer<typeof updateEquipmentRequestSchema>;

export const listEquipmentQuerySchema = createSortableQuerySchema(
  ['displayOrder', 'name', 'createdAt', 'updatedAt'] as const,
  'displayOrder',
).extend({
  status: masterDataStatusSchema.optional(),
});
export type ListEquipmentQuery = z.infer<typeof listEquipmentQuerySchema>;

export const changeMasterStatusRequestSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
});
export type ChangeMasterStatusRequest = z.infer<typeof changeMasterStatusRequestSchema>;
