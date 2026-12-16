import { z } from 'zod';

import { createSortableQuerySchema } from '../common/pagination.js';
import { exerciseSummaryDtoSchema } from './workout-exercise.contract.js';

export const workoutDayIdParamsSchema = z.object({
  id: z.string().uuid('Invalid workout day identifier.'),
});

const exerciseIdsSchema = z.array(z.string().uuid('Invalid exercise identifier.'));

export const createWorkoutDayRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Day name is required.')
    .max(160, 'Day name must be at most 160 characters.'),
  exerciseIds: exerciseIdsSchema.default([]),
});
export type CreateWorkoutDayRequest = z.infer<typeof createWorkoutDayRequestSchema>;

export const updateWorkoutDayRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Day name is required.')
      .max(160, 'Day name must be at most 160 characters.')
      .optional(),
    exerciseIds: exerciseIdsSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided.',
  });
export type UpdateWorkoutDayRequest = z.infer<typeof updateWorkoutDayRequestSchema>;

export const workoutDayExerciseItemDtoSchema = z.object({
  id: z.string().uuid(),
  exerciseId: z.string().uuid(),
  sortOrder: z.number().int().min(1),
  exercise: exerciseSummaryDtoSchema,
});
export type WorkoutDayExerciseItemDto = z.infer<typeof workoutDayExerciseItemDtoSchema>;

export const workoutDaySummaryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  totalExercises: z.number().int().min(0),
  totalDurationSeconds: z.number().int().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkoutDaySummaryDto = z.infer<typeof workoutDaySummaryDtoSchema>;

export const workoutDayDetailDtoSchema = workoutDaySummaryDtoSchema.extend({
  exercises: z.array(workoutDayExerciseItemDtoSchema),
});
export type WorkoutDayDetailDto = z.infer<typeof workoutDayDetailDtoSchema>;

export const listWorkoutDaysQuerySchema = createSortableQuerySchema(
  ['name', 'createdAt', 'updatedAt'] as const,
  'updatedAt',
);
export type ListWorkoutDaysQuery = z.infer<typeof listWorkoutDaysQuerySchema>;
