import { type WorkoutWeek, type WorkoutWeekDay } from '@/generated/prisma/client';
import { WorkoutWeekEntity } from '@/modules/workout/domain/entities/workout-week.entity';

import { mapWorkoutDayFromPrisma, type PrismaWorkoutDayWithExercises } from './workout-day.mapper';

export type PrismaWorkoutWeekWithDays = WorkoutWeek & {
  days: Array<
    WorkoutWeekDay & {
      workoutDay: PrismaWorkoutDayWithExercises | null;
    }
  >;
};

export function mapWorkoutWeekFromPrisma(row: PrismaWorkoutWeekWithDays): WorkoutWeekEntity {
  return WorkoutWeekEntity.rehydrate({
    id: row.id,
    name: row.name,
    createdByAdminId: row.createdByAdminId,
    updatedByAdminId: row.updatedByAdminId,
    days: row.days
      .slice()
      .sort((a, b) => a.dayPosition - b.dayPosition)
      .map((slot) => ({
        id: slot.id,
        dayPosition: slot.dayPosition,
        isRestDay: slot.isRestDay,
        workoutDayId: slot.workoutDayId,
        workoutDay:
          !slot.isRestDay && slot.workoutDay ? mapWorkoutDayFromPrisma(slot.workoutDay) : null,
      })),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
