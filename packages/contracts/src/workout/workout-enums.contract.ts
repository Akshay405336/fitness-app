import { z } from 'zod';

export const WORKOUT_ERROR_CODES = {
  CATEGORY_NAME_CONFLICT: 'CATEGORY_NAME_CONFLICT',
  CATEGORY_SLUG_CONFLICT: 'CATEGORY_SLUG_CONFLICT',
  CATEGORY_IN_USE: 'CATEGORY_IN_USE',
  MUSCLE_GROUP_NAME_CONFLICT: 'MUSCLE_GROUP_NAME_CONFLICT',
  MUSCLE_GROUP_SLUG_CONFLICT: 'MUSCLE_GROUP_SLUG_CONFLICT',
  MUSCLE_GROUP_IN_USE: 'MUSCLE_GROUP_IN_USE',
  EQUIPMENT_NAME_CONFLICT: 'EQUIPMENT_NAME_CONFLICT',
  EQUIPMENT_SLUG_CONFLICT: 'EQUIPMENT_SLUG_CONFLICT',
  EQUIPMENT_IN_USE: 'EQUIPMENT_IN_USE',
  EXERCISE_NAME_CONFLICT: 'EXERCISE_NAME_CONFLICT',
  EXERCISE_CODE_CONFLICT: 'EXERCISE_CODE_CONFLICT',
  EXERCISE_SLUG_CONFLICT: 'EXERCISE_SLUG_CONFLICT',
  EXERCISE_IN_USE: 'EXERCISE_IN_USE',
  WORKOUT_DAY_NAME_CONFLICT: 'WORKOUT_DAY_NAME_CONFLICT',
  WORKOUT_DAY_IN_USE: 'WORKOUT_DAY_IN_USE',
  WORKOUT_WEEK_NAME_CONFLICT: 'WORKOUT_WEEK_NAME_CONFLICT',
  WORKOUT_WEEK_IN_USE: 'WORKOUT_WEEK_IN_USE',
  INVALID_EXERCISE_TRACKING_CONFIG: 'INVALID_EXERCISE_TRACKING_CONFIG',
  INVALID_EXERCISE_ALTERNATIVE: 'INVALID_EXERCISE_ALTERNATIVE',
  PACKAGE_CODE_CONFLICT: 'PACKAGE_CODE_CONFLICT',
  PACKAGE_SLUG_CONFLICT: 'PACKAGE_SLUG_CONFLICT',
  PACKAGE_TITLE_CONFLICT: 'PACKAGE_TITLE_CONFLICT',
  PACKAGE_VALIDATION_FAILED: 'PACKAGE_VALIDATION_FAILED',
  PACKAGE_REVISION_CONFLICT: 'PACKAGE_REVISION_CONFLICT',
  DAY_CONVERSION_CONFIRMATION_REQUIRED: 'DAY_CONVERSION_CONFIRMATION_REQUIRED',
  DURATION_SHRINK_CONFIRMATION_REQUIRED: 'DURATION_SHRINK_CONFIRMATION_REQUIRED',
  MEDIA_ASSET_IN_USE: 'MEDIA_ASSET_IN_USE',
  MEDIA_FILE_TOO_LARGE: 'MEDIA_FILE_TOO_LARGE',
  MEDIA_UNSUPPORTED_TYPE: 'MEDIA_UNSUPPORTED_TYPE',
  MEDIA_INVALID_FILE: 'MEDIA_INVALID_FILE',
  STORAGE_UNAVAILABLE: 'STORAGE_UNAVAILABLE',
} as const;

export type WorkoutErrorCode = (typeof WORKOUT_ERROR_CODES)[keyof typeof WORKOUT_ERROR_CODES];

export const masterDataStatusSchema = z.enum(['ACTIVE', 'INACTIVE', 'ARCHIVED']);
export type MasterDataStatusDto = z.infer<typeof masterDataStatusSchema>;

export const bodyRegionSchema = z.enum(['UPPER_BODY', 'LOWER_BODY', 'CORE', 'FULL_BODY']);
export type BodyRegionDto = z.infer<typeof bodyRegionSchema>;

export const muscleGroupRoleSchema = z.enum(['PRIMARY', 'SECONDARY']);
export type MuscleGroupRoleDto = z.infer<typeof muscleGroupRoleSchema>;

export const workoutDifficultySchema = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
export type WorkoutDifficultyDto = z.infer<typeof workoutDifficultySchema>;

export const workoutLocationSchema = z.enum(['HOME', 'GYM', 'OUTDOOR']);
export type WorkoutLocationDto = z.infer<typeof workoutLocationSchema>;

export const exerciseTrackingModeSchema = z.enum([
  'REPS',
  'WEIGHT_AND_REPS',
  'DURATION',
  'DISTANCE',
  'DISTANCE_AND_DURATION',
]);
export type ExerciseTrackingModeDto = z.infer<typeof exerciseTrackingModeSchema>;

export const contentPublishStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']);
export type ContentPublishStatusDto = z.infer<typeof contentPublishStatusSchema>;

export const mediaAssetKindSchema = z.enum(['IMAGE', 'VIDEO']);
export type MediaAssetKindDto = z.infer<typeof mediaAssetKindSchema>;

export const mediaAssetPurposeSchema = z.enum([
  'EXERCISE_THUMBNAIL',
  'EXERCISE_VIDEO',
  'PACKAGE_COVER',
  'PACKAGE_BANNER',
  'GENERAL',
]);
export type MediaAssetPurposeDto = z.infer<typeof mediaAssetPurposeSchema>;

export const workoutGoalSchema = z.enum([
  'STRENGTH',
  'HYPERTROPHY',
  'FAT_LOSS',
  'ENDURANCE',
  'MOBILITY',
  'GENERAL_FITNESS',
  'ATHLETIC_PERFORMANCE',
]);
export type WorkoutGoalDto = z.infer<typeof workoutGoalSchema>;

export const packageAccessTypeSchema = z.enum(['FREE', 'PREMIUM']);
export type PackageAccessTypeDto = z.infer<typeof packageAccessTypeSchema>;

export const packageRevisionStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'SUPERSEDED']);
export type PackageRevisionStatusDto = z.infer<typeof packageRevisionStatusSchema>;

export const workoutDayTypeSchema = z.enum([
  'UNCONFIGURED',
  'WORKOUT',
  'REST',
  'ACTIVE_RECOVERY',
  'ASSESSMENT',
]);
export type WorkoutDayTypeDto = z.infer<typeof workoutDayTypeSchema>;

export const workoutPhaseSchema = z.enum(['WARM_UP', 'MAIN_WORKOUT', 'COOL_DOWN']);
export type WorkoutPhaseDto = z.infer<typeof workoutPhaseSchema>;

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB
export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;
export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'] as const;

export const MIN_PACKAGE_DURATION_DAYS = 1;
export const MAX_PACKAGE_DURATION_DAYS = 365;

export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const codePattern = /^[A-Z0-9][A-Z0-9_-]{1,62}$/;
