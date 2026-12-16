import { z } from 'zod';

import { createSortableQuerySchema } from '../common/pagination.js';
import { workoutDaySummaryDtoSchema } from './workout-day.contract.js';

export const workoutWeekIdParamsSchema = z.object({
  id: z.string().uuid('Invalid workout week identifier.'),
});

export const workoutWeekDaySlotInputSchema = z
  .object({
    dayPosition: z.coerce
      .number()
      .int()
      .min(1, 'Day position must be between 1 and 7.')
      .max(7, 'Day position must be between 1 and 7.'),
    isRestDay: z.boolean(),
    workoutDayId: z.string().uuid('Select a valid workout day.').nullable().optional(),
  })
  .superRefine((slot, ctx) => {
    if (slot.isRestDay && slot.workoutDayId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['workoutDayId'],
        message: 'Rest day cannot reference a workout day.',
      });
    }
    if (!slot.isRestDay && !slot.workoutDayId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['workoutDayId'],
        message: `Select a Workout Day or Rest Day for Day ${slot.dayPosition}.`,
      });
    }
  });
export type WorkoutWeekDaySlotInput = z.infer<typeof workoutWeekDaySlotInputSchema>;

const sevenDaySlotsSchema = z
  .array(workoutWeekDaySlotInputSchema)
  .length(7, 'All 7 days (Day 1 through Day 7) must be configured.')
  .refine((slots) => {
    const positions = new Set(slots.map((s) => s.dayPosition));
    return positions.size === 7 && [1, 2, 3, 4, 5, 6, 7].every((pos) => positions.has(pos));
  }, 'Each day position from 1 to 7 must appear exactly once.');

export const createWorkoutWeekRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Week name is required.')
    .max(160, 'Week name must be at most 160 characters.'),
  days: sevenDaySlotsSchema,
});
export type CreateWorkoutWeekRequest = z.infer<typeof createWorkoutWeekRequestSchema>;

export const updateWorkoutWeekRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Week name is required.')
      .max(160, 'Week name must be at most 160 characters.')
      .optional(),
    days: sevenDaySlotsSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided.',
  });
export type UpdateWorkoutWeekRequest = z.infer<typeof updateWorkoutWeekRequestSchema>;

export const workoutWeekDaySlotDtoSchema = z.object({
  id: z.string().uuid(),
  dayPosition: z.number().int().min(1).max(7),
  isRestDay: z.boolean(),
  workoutDayId: z.string().uuid().nullable(),
  workoutDay: workoutDaySummaryDtoSchema.nullable(),
});
export type WorkoutWeekDaySlotDto = z.infer<typeof workoutWeekDaySlotDtoSchema>;

export const workoutWeekSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  totalDays: z.number().int().min(7).max(7),
  totalWorkoutDays: z.number().int().min(0).max(7),
  totalRestDays: z.number().int().min(0).max(7),
  totalExercises: z.number().int().min(0),
  totalDurationSeconds: z.number().int().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkoutWeekSummaryDto = z.infer<typeof workoutWeekSummaryDtoSchema>;

export const workoutWeekDetailDtoSchema = workoutWeekSummaryDtoSchema.extend({
  days: z.array(workoutWeekDaySlotDtoSchema),
});
export type WorkoutWeekDetailDto = z.infer<typeof workoutWeekDetailDtoSchema>;

export const listWorkoutWeeksQuerySchema = createSortableQuerySchema(
  ['name', 'createdAt', 'updatedAt'] as const,
  'updatedAt',
);
export type ListWorkoutWeeksQuery = z.infer<typeof listWorkoutWeeksQuerySchema>;
