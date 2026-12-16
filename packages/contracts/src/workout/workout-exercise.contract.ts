import { z } from 'zod';

import { createSortableQuerySchema } from '../common/pagination.js';
import {
  codePattern,
  contentPublishStatusSchema,
  exerciseTrackingModeSchema,
  muscleGroupRoleSchema,
  slugPattern,
  workoutDifficultySchema,
  workoutLocationSchema,
  workoutPhaseSchema,
} from './workout-enums.contract.js';
import { mediaAssetDtoSchema } from './workout-media.contract.js';

export const exerciseIdParamsSchema = z.object({
  id: z.string().uuid('Invalid exercise identifier.'),
});

export const exerciseInstructionStepSchema = z.object({
  stepNumber: z.coerce.number().int().min(1).max(50),
  title: z.string().trim().max(120).optional().nullable(),
  description: z.string().trim().min(1, 'Step description is required.').max(1500),
  tip: z.string().trim().max(500).optional().nullable(),
});
export type ExerciseInstructionStepDto = z.infer<typeof exerciseInstructionStepSchema>;

export const exerciseMuscleAssignmentInputSchema = z.object({
  muscleGroupId: z.string().uuid('Invalid muscle group identifier.'),
  role: muscleGroupRoleSchema,
});
export type ExerciseMuscleAssignmentInput = z.infer<typeof exerciseMuscleAssignmentInputSchema>;

export const exerciseAlternativeInputSchema = z.object({
  alternativeExerciseId: z.string().uuid('Invalid alternative exercise identifier.'),
  displayOrder: z.coerce.number().int().min(0).max(100).default(0),
  note: z.string().trim().max(255).nullish(),
});
export type ExerciseAlternativeInput = z.infer<typeof exerciseAlternativeInputSchema>;

export const exercisePrescriptionDefaultsSchema = z.object({
  defaultSets: z.coerce.number().int().min(1).max(100).nullish(),
  defaultRepsMin: z.coerce.number().int().min(1).max(500).nullish(),
  defaultRepsMax: z.coerce.number().int().min(1).max(500).nullish(),
  defaultWeightKg: z.coerce.number().min(0).max(2000).nullish(),
  defaultDurationSeconds: z.coerce.number().int().min(1).max(86400).nullish(),
  defaultDistanceMeters: z.coerce.number().min(1).max(200000).nullish(),
  defaultRestSeconds: z.coerce.number().int().min(0).max(3600).nullish(),
  defaultTempo: z.string().trim().max(40).nullish(),
});

function validateExerciseDefaults(
  data: {
    trackingMode?: string;
    defaultRepsMin?: number | null;
    defaultRepsMax?: number | null;
    defaultDurationSeconds?: number | null;
    defaultDistanceMeters?: number | null;
    defaultWeightKg?: number | null;
  },
  ctx: z.RefinementCtx,
) {
  if (
    data.defaultRepsMin != null &&
    data.defaultRepsMax != null &&
    data.defaultRepsMax < data.defaultRepsMin
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['defaultRepsMax'],
      message: 'Maximum reps must be greater than or equal to minimum reps.',
    });
  }
}

export const createExerciseRequestSchema = exercisePrescriptionDefaultsSchema
  .extend({
    exerciseCode: z
      .string()
      .trim()
      .toUpperCase()
      .regex(
        codePattern,
        'Exercise code must use uppercase letters, numbers, hyphens, or underscores.',
      )
      .optional(),
    name: z.string().trim().min(2, 'Exercise name must be at least 2 characters.').max(160),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(slugPattern, 'Slug must contain lowercase letters, numbers, and hyphens only.')
      .min(2)
      .max(180)
      .optional(),
    shortDescription: z.string().trim().max(500).nullish(),
    description: z.string().trim().max(5000).nullish(),
    categoryLabel: z.string().trim().max(160).nullish(),
    targetMusclesLabel: z.string().trim().max(255).nullish(),
    equipmentLabel: z.string().trim().max(255).nullish(),
    focusAreas: z.string().trim().max(255).nullish(),
    howToPerform: z.string().trim().max(5000).nullish(),
    commonMistakes: z.string().trim().max(5000).nullish(),
    difficulty: workoutDifficultySchema.default('BEGINNER'),
    locations: z
      .array(workoutLocationSchema)
      .refine((items) => new Set(items).size === items.length, 'Locations must be unique.')
      .default(['HOME', 'GYM']),
    trackingMode: exerciseTrackingModeSchema.default('REPS'),
    instructions: z.array(exerciseInstructionStepSchema).max(30).default([]),
    safetyNotes: z.string().trim().max(2000).nullish(),
    thumbnailMediaId: z.string().uuid().nullish(),
    videoMediaId: z.string().uuid().nullish(),
    publishImmediately: z.boolean().default(false),
    categoryIds: z
      .array(z.string().uuid())
      .default([])
      .refine((ids) => new Set(ids).size === ids.length, 'Categories must be unique.'),
    muscleGroups: z
      .array(exerciseMuscleAssignmentInputSchema)
      .default([])
      .refine(
        (items) => new Set(items.map((item) => item.muscleGroupId)).size === items.length,
        'The same muscle group cannot be assigned as both primary and secondary.',
      ),
    equipmentIds: z
      .array(z.string().uuid())
      .default([])
      .refine((ids) => new Set(ids).size === ids.length, 'Equipment items must be unique.'),
    alternatives: z
      .array(exerciseAlternativeInputSchema)
      .default([])
      .refine(
        (items) => new Set(items.map((item) => item.alternativeExerciseId)).size === items.length,
        'Alternative exercises must be unique.',
      ),
  })
  .superRefine(validateExerciseDefaults);
export type CreateExerciseRequest = z.infer<typeof createExerciseRequestSchema>;

export const updateExerciseRequestSchema = exercisePrescriptionDefaultsSchema
  .extend({
    exerciseCode: z
      .string()
      .trim()
      .toUpperCase()
      .regex(
        codePattern,
        'Exercise code must use uppercase letters, numbers, hyphens, or underscores.',
      )
      .optional(),
    name: z.string().trim().min(2).max(160).optional(),
    slug: z.string().trim().toLowerCase().regex(slugPattern).min(2).max(180).optional(),
    shortDescription: z.string().trim().max(500).nullish(),
    description: z.string().trim().max(5000).nullish(),
    categoryLabel: z.string().trim().max(160).nullish(),
    targetMusclesLabel: z.string().trim().max(255).nullish(),
    equipmentLabel: z.string().trim().max(255).nullish(),
    focusAreas: z.string().trim().max(255).nullish(),
    howToPerform: z.string().trim().max(5000).nullish(),
    commonMistakes: z.string().trim().max(5000).nullish(),
    difficulty: workoutDifficultySchema.optional(),
    locations: z
      .array(workoutLocationSchema)
      .min(1)
      .refine((items) => new Set(items).size === items.length, 'Locations must be unique.')
      .optional(),
    trackingMode: exerciseTrackingModeSchema.optional(),
    instructions: z.array(exerciseInstructionStepSchema).max(30).optional(),
    safetyNotes: z.string().trim().max(2000).nullish(),
    thumbnailMediaId: z.string().uuid().nullish(),
    videoMediaId: z.string().uuid().nullish(),
    categoryIds: z
      .array(z.string().uuid())
      .refine((ids) => new Set(ids).size === ids.length, 'Categories must be unique.')
      .optional(),
    muscleGroups: z
      .array(exerciseMuscleAssignmentInputSchema)
      .refine(
        (items) => new Set(items.map((item) => item.muscleGroupId)).size === items.length,
        'The same muscle group cannot be assigned as both primary and secondary.',
      )
      .optional(),
    equipmentIds: z
      .array(z.string().uuid())
      .refine((ids) => new Set(ids).size === ids.length, 'Equipment items must be unique.')
      .optional(),
    alternatives: z
      .array(exerciseAlternativeInputSchema)
      .refine(
        (items) => new Set(items.map((item) => item.alternativeExerciseId)).size === items.length,
        'Alternative exercises must be unique.',
      )
      .optional(),
  })
  .superRefine(validateExerciseDefaults)
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided.',
  });
export type UpdateExerciseRequest = z.infer<typeof updateExerciseRequestSchema>;

export const setExerciseAlternativesRequestSchema = z.object({
  alternatives: z
    .array(exerciseAlternativeInputSchema)
    .refine(
      (items) => new Set(items.map((item) => item.alternativeExerciseId)).size === items.length,
      'Alternative exercises must be unique.',
    ),
});
export type SetExerciseAlternativesRequest = z.infer<typeof setExerciseAlternativesRequestSchema>;

export const exerciseCategorySummaryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
});

export const exerciseMuscleSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  bodyRegion: z.string(),
  role: muscleGroupRoleSchema,
});

export const exerciseEquipmentSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
});

export const exerciseAlternativeSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  exerciseCode: z.string(),
  name: z.string(),
  slug: z.string(),
  difficulty: workoutDifficultySchema,
  trackingMode: exerciseTrackingModeSchema,
  status: contentPublishStatusSchema,
  displayOrder: z.number().int(),
  note: z.string().nullable(),
});

export const exerciseSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  exerciseCode: z.string(),
  name: z.string(),
  slug: z.string(),
  shortDescription: z.string().nullable(),
  categoryLabel: z.string().nullable(),
  targetMusclesLabel: z.string().nullable(),
  equipmentLabel: z.string().nullable(),
  focusAreas: z.string().nullable(),
  howToPerform: z.string().nullable(),
  commonMistakes: z.string().nullable(),
  defaultDurationSeconds: z.number().int().nullable(),
  difficulty: workoutDifficultySchema,
  locations: z.array(workoutLocationSchema),
  trackingMode: exerciseTrackingModeSchema,
  status: contentPublishStatusSchema,
  isBodyweight: z.boolean(),
  thumbnailMedia: mediaAssetDtoSchema.nullable(),
  hasVideo: z.boolean(),
  categories: z.array(exerciseCategorySummaryDtoSchema),
  muscleGroups: z.array(exerciseMuscleSummaryDtoSchema),
  equipment: z.array(exerciseEquipmentSummaryDtoSchema),
  packageUsageCount: z.number().int().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type ExerciseSummaryDto = z.infer<typeof exerciseSummaryDtoSchema>;

export const exerciseDetailDtoSchema = exerciseSummaryDtoSchema.extend({
  description: z.string().nullable(),
  instructions: z.array(exerciseInstructionStepSchema),
  safetyNotes: z.string().nullable(),
  videoMedia: mediaAssetDtoSchema.nullable(),
  defaultSets: z.number().int().nullable(),
  defaultRepsMin: z.number().int().nullable(),
  defaultRepsMax: z.number().int().nullable(),
  defaultWeightKg: z.number().nullable(),
  defaultDistanceMeters: z.number().nullable(),
  defaultRestSeconds: z.number().int().nullable(),
  defaultTempo: z.string().nullable(),
  version: z.number().int(),
  publishedVersion: z.number().int().nullable(),
  publishedAt: z.string().datetime().nullable(),
  archivedAt: z.string().datetime().nullable(),
  alternatives: z.array(exerciseAlternativeSummaryDtoSchema),
});
export type ExerciseDetailDto = z.infer<typeof exerciseDetailDtoSchema>;

export const exerciseUsagePackageDtoSchema = z.object({
  packageId: z.string().uuid(),
  packageCode: z.string(),
  packageTitle: z.string(),
  packageStatus: contentPublishStatusSchema,
  revisionNumber: z.number().int(),
  revisionStatus: z.enum(['DRAFT', 'PUBLISHED', 'SUPERSEDED']),
  occurrences: z.array(
    z.object({
      weekNumber: z.number().int(),
      dayOfWeek: z.number().int(),
      overallDayNumber: z.number().int(),
      dayTitle: z.string().nullable(),
      phase: workoutPhaseSchema,
    }),
  ),
});
export type ExerciseUsagePackageDto = z.infer<typeof exerciseUsagePackageDtoSchema>;

export const listExercisesQuerySchema = createSortableQuerySchema(
  ['name', 'exerciseCode', 'difficulty', 'createdAt', 'updatedAt'] as const,
  'updatedAt',
).extend({
  status: contentPublishStatusSchema.optional(),
  difficulty: workoutDifficultySchema.optional(),
  trackingMode: exerciseTrackingModeSchema.optional(),
  location: workoutLocationSchema.optional(),
  categoryId: z.string().uuid().optional(),
  muscleGroupId: z.string().uuid().optional(),
  equipmentId: z.string().uuid().optional(),
  bodyweightOnly: z.preprocess(
    (v) => (v === 'true' ? true : v === 'false' ? false : v),
    z.boolean().optional(),
  ),
});
export type ListExercisesQuery = z.infer<typeof listExercisesQuerySchema>;
