import { type WorkoutDay, type WorkoutDayExercise } from '@/generated/prisma/client';
import { WorkoutDayEntity } from '@/modules/workout/domain/entities/workout-day.entity';

import { mapExerciseFromPrisma, type PrismaExerciseWithRelations } from './exercise.mapper';

export type PrismaWorkoutDayWithExercises = WorkoutDay & {
  exercises: Array<
    WorkoutDayExercise & {
      exercise: PrismaExerciseWithRelations;
    }
  >;
};

export function mapWorkoutDayFromPrisma(row: PrismaWorkoutDayWithExercises): WorkoutDayEntity {
  return WorkoutDayEntity.rehydrate({
    id: row.id,
    name: row.name,
    createdByAdminId: row.createdByAdminId,
    updatedByAdminId: row.updatedByAdminId,
    exercises: row.exercises
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => ({
        id: item.id,
        exerciseId: item.exerciseId,
        sortOrder: item.sortOrder,
        exercise: mapExerciseFromPrisma(item.exercise),
      })),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
