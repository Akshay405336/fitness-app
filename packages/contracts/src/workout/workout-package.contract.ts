import { z } from 'zod';

import { createSortableQuerySchema } from '../common/pagination.js';
import { workoutDayDetailDtoSchema } from './workout-day.contract.js';
import {
  exerciseTrackingModeSchema,
  packageAccessTypeSchema,
  workoutDayTypeSchema,
  workoutDifficultySchema,
  workoutGoalSchema,
  workoutLocationSchema,
  workoutPhaseSchema,
} from './workout-enums.contract.js';
import {
  exerciseCategorySummaryDtoSchema,
  exerciseInstructionStepSchema,
} from './workout-exercise.contract.js';
import { mediaAssetDtoSchema } from './workout-media.contract.js';

export const workoutPackageIdParamsSchema = z.object({
  packageId: z.string().uuid('Invalid workout package identifier.'),
});

export const createWorkoutPackageRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Package name is required.')
    .max(180, 'Package name must be at most 180 characters.'),
  description: z.string().trim().max(5000).nullish(),
  coverMediaId: z.string().uuid('Invalid cover image identifier.').nullish(),
  weekIds: z.array(z.string().uuid('Invalid workout week identifier.')).default([]),
});
export type CreateWorkoutPackageRequest = z.infer<typeof createWorkoutPackageRequestSchema>;

export const updateWorkoutPackageRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Package name is required.')
      .max(180, 'Package name must be at most 180 characters.')
      .optional(),
    description: z.string().trim().max(5000).nullish(),
    coverMediaId: z.string().uuid('Invalid cover image identifier.').nullish(),
    weekIds: z.array(z.string().uuid('Invalid workout week identifier.')).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided.',
  });
export type UpdateWorkoutPackageRequest = z.infer<typeof updateWorkoutPackageRequestSchema>;

export const workoutPackageWeekDayItemDtoSchema = z.object({
  id: z.string().uuid(),
  dayPosition: z.number().int().min(1).max(7),
  packageDayNumber: z.number().int().min(1),
  isRestDay: z.boolean(),
  workoutDayId: z.string().uuid().nullable(),
  workoutDay: workoutDayDetailDtoSchema.nullable(),
});
export type WorkoutPackageWeekDayItemDto = z.infer<typeof workoutPackageWeekDayItemDtoSchema>;

export const workoutPackageWeekItemDtoSchema = z.object({
  id: z.string().uuid(),
  sortOrder: z.number().int().min(1),
  weekNumber: z.number().int().min(1),
  startDayNumber: z.number().int().min(1),
  endDayNumber: z.number().int().min(7),
  workoutWeekId: z.string().uuid(),
  weekName: z.string(),
  totalDays: z.number().int().min(7).max(7),
  totalWorkoutDays: z.number().int().min(0).max(7),
  totalRestDays: z.number().int().min(0).max(7),
  totalExercises: z.number().int().min(0),
  totalDurationSeconds: z.number().int().min(0),
  days: z.array(workoutPackageWeekDayItemDtoSchema),
});
export type WorkoutPackageWeekItemDto = z.infer<typeof workoutPackageWeekItemDtoSchema>;

export const workoutPackageSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  packageCode: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  coverMedia: mediaAssetDtoSchema.nullable(),
  totalWeeks: z.number().int().min(0),
  totalDays: z.number().int().min(0),
  totalWorkoutDays: z.number().int().min(0),
  totalRestDays: z.number().int().min(0),
  totalExercises: z.number().int().min(0),
  totalDurationSeconds: z.number().int().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkoutPackageSummaryDto = z.infer<typeof workoutPackageSummaryDtoSchema>;

export const workoutPackageDetailDtoSchema = workoutPackageSummaryDtoSchema.extend({
  weeks: z.array(workoutPackageWeekItemDtoSchema),
});
export type WorkoutPackageDetailDto = z.infer<typeof workoutPackageDetailDtoSchema>;

export const listWorkoutPackagesQuerySchema = createSortableQuerySchema(
  ['name', 'createdAt', 'updatedAt'] as const,
  'updatedAt',
);
export type ListWorkoutPackagesQuery = z.infer<typeof listWorkoutPackagesQuerySchema>;

// =============================================================================
// MOBILE CATALOG READ CONTRACTS (/api/v1/workouts)
// =============================================================================

export const catalogExerciseInstructionSchema = exerciseInstructionStepSchema;

export const workoutPackageMuscleSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  bodyRegion: z.string(),
});

export const catalogWorkoutPackageSummarySchema = z.object({
  id: z.string().uuid(),
  packageCode: z.string(),
  slug: z.string(),
  title: z.string(),
  shortDescription: z.string().nullable(),
  goal: workoutGoalSchema,
  difficulty: workoutDifficultySchema,
  accessType: packageAccessTypeSchema,
  isLocked: z.boolean(),
  locations: z.array(workoutLocationSchema),
  durationDays: z.number().int(),
  totalWeeks: z.number().int(),
  estimatedMinutesPerDay: z.number().int().nullable(),
  isFeatured: z.boolean(),
  coverImageUrl: z.string().nullable(),
  bannerImageUrl: z.string().nullable(),
  categories: z.array(exerciseCategorySummaryDtoSchema),
  muscleGroups: z.array(workoutPackageMuscleSummaryDtoSchema),
  publishedRevisionNumber: z.number().int(),
  publishedAt: z.string().datetime(),
});
export type CatalogWorkoutPackageSummary = z.infer<typeof catalogWorkoutPackageSummarySchema>;

export const catalogDayExerciseSchema = z.object({
  id: z.string().uuid(),
  exerciseId: z.string().uuid(),
  exerciseCode: z.string(),
  name: z.string(),
  slug: z.string(),
  phase: workoutPhaseSchema,
  sortOrder: z.number().int(),
  trackingMode: exerciseTrackingModeSchema,
  thumbnailUrl: z.string().nullable(),
  videoUrl: z.string().nullable(),
  sets: z.number().int().nullable(),
  repsMin: z.number().int().nullable(),
  repsMax: z.number().int().nullable(),
  targetWeightKg: z.number().nullable(),
  durationSeconds: z.number().int().nullable(),
  distanceMeters: z.number().nullable(),
  restSeconds: z.number().int().nullable(),
  tempo: z.string().nullable(),
  notes: z.string().nullable(),
  isOptional: z.boolean(),
  instructions: z.array(catalogExerciseInstructionSchema),
});

export const catalogWorkoutDaySchema = z.object({
  id: z.string().uuid(),
  weekNumber: z.number().int(),
  dayOfWeek: z.number().int(),
  overallDayNumber: z.number().int(),
  dayType: workoutDayTypeSchema,
  title: z.string().nullable(),
  description: z.string().nullable(),
  focusSummary: z.string().nullable(),
  estimatedDurationMinutes: z.number().int().nullable(),
  exerciseCount: z.number().int(),
  exercises: z.array(catalogDayExerciseSchema),
});

export const catalogWorkoutPackageDetailSchema = catalogWorkoutPackageSummarySchema.extend({
  description: z.string().nullable(),
  weeks: z.array(
    z.object({
      id: z.string().uuid(),
      weekNumber: z.number().int(),
      title: z.string().nullable(),
      description: z.string().nullable(),
      days: z.array(catalogWorkoutDaySchema),
    }),
  ),
});
export type CatalogWorkoutPackageDetail = z.infer<typeof catalogWorkoutPackageDetailSchema>;

export const listCatalogPackagesQuerySchema = createSortableQuerySchema(
  ['title', 'durationDays', 'publishedAt'] as const,
  'publishedAt',
).extend({
  goal: workoutGoalSchema.optional(),
  difficulty: workoutDifficultySchema.optional(),
  accessType: packageAccessTypeSchema.optional(),
  location: workoutLocationSchema.optional(),
  categoryId: z.string().uuid().optional(),
  isFeatured: z.preprocess(
    (v) => (v === 'true' ? true : v === 'false' ? false : v),
    z.boolean().optional(),
  ),
});
export type ListCatalogPackagesQuery = z.infer<typeof listCatalogPackagesQuerySchema>;
