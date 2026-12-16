import {
  type CatalogWorkoutPackageDetail,
  type CatalogWorkoutPackageSummary,
  type EquipmentDto,
  type ExerciseDetailDto,
  type ExerciseSummaryDto,
  type MediaAssetDto,
  type MuscleGroupDto,
  type WorkoutCategoryDto,
  type WorkoutDayDetailDto,
  type WorkoutDaySummaryDto,
  type WorkoutPackageDetailDto,
  type WorkoutPackageSummaryDto,
  type WorkoutWeekDetailDto,
  type WorkoutWeekSummaryDto,
} from '@fitness/contracts';

import { type EquipmentEntity } from '@/modules/workout/domain/entities/equipment.entity';
import { type ExerciseEntity } from '@/modules/workout/domain/entities/exercise.entity';
import { type MediaAssetEntity } from '@/modules/workout/domain/entities/media-asset.entity';
import { type MuscleGroupEntity } from '@/modules/workout/domain/entities/muscle-group.entity';
import { type WorkoutCategoryEntity } from '@/modules/workout/domain/entities/workout-category.entity';
import { type WorkoutDayEntity } from '@/modules/workout/domain/entities/workout-day.entity';
import { type WorkoutPackageEntity } from '@/modules/workout/domain/entities/workout-package.entity';
import { type WorkoutWeekEntity } from '@/modules/workout/domain/entities/workout-week.entity';

export function toWorkoutCategoryDto(entity: WorkoutCategoryEntity): WorkoutCategoryDto {
  const p = entity.props;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    displayOrder: p.displayOrder,
    status: p.status,
    archivedAt: p.archivedAt ? p.archivedAt.toISOString() : null,
    exerciseCount: p.exerciseCount,
    packageCount: p.packageCount,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function toMuscleGroupDto(entity: MuscleGroupEntity): MuscleGroupDto {
  const p = entity.props;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    bodyRegion: p.bodyRegion,
    description: p.description,
    displayOrder: p.displayOrder,
    status: p.status,
    archivedAt: p.archivedAt ? p.archivedAt.toISOString() : null,
    exerciseCount: p.exerciseCount,
    packageCount: p.packageCount,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function toEquipmentDto(entity: EquipmentEntity): EquipmentDto {
  const p = entity.props;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    displayOrder: p.displayOrder,
    status: p.status,
    archivedAt: p.archivedAt ? p.archivedAt.toISOString() : null,
    exerciseCount: p.exerciseCount,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function buildAdminMediaAccessUrl(mediaId: string): string {
  return `/api/admin/workouts/media/${mediaId}/content`;
}

export function buildCatalogMediaAccessUrl(mediaId: string): string {
  return `/api/v1/workouts/media/${mediaId}/content`;
}

export function toMediaAssetDto(entity: MediaAssetEntity): MediaAssetDto {
  const p = entity.props;
  return {
    id: p.id,
    storageKey: p.storageKey,
    provider: p.provider,
    mediaKind: p.mediaKind,
    purpose: p.purpose,
    originalFileName: p.originalFileName,
    mimeType: p.mimeType,
    fileSizeBytes: p.fileSizeBytes,
    width: p.width,
    height: p.height,
    durationSeconds: p.durationSeconds,
    accessUrl: buildAdminMediaAccessUrl(p.id),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function toExerciseSummaryDto(entity: ExerciseEntity): ExerciseSummaryDto {
  const p = entity.props;
  return {
    id: p.id,
    exerciseCode: p.exerciseCode,
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    categoryLabel: p.categoryLabel,
    targetMusclesLabel: p.targetMusclesLabel,
    equipmentLabel: p.equipmentLabel,
    focusAreas: p.focusAreas,
    howToPerform: p.howToPerform,
    commonMistakes: p.commonMistakes,
    defaultDurationSeconds: p.defaultDurationSeconds,
    difficulty: p.difficulty,
    locations: p.locations,
    trackingMode: p.trackingMode,
    status: p.status,
    isBodyweight: entity.isBodyweight,
    thumbnailMedia: p.thumbnailMedia ? toMediaAssetDto(p.thumbnailMedia) : null,
    hasVideo: Boolean(p.videoMediaId),
    categories: p.categories,
    muscleGroups: p.muscleGroups,
    equipment: p.equipment,
    packageUsageCount: p.packageUsageCount,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function toExerciseDetailDto(entity: ExerciseEntity): ExerciseDetailDto {
  const p = entity.props;
  return {
    ...toExerciseSummaryDto(entity),
    description: p.description,
    instructions: p.instructions,
    safetyNotes: p.safetyNotes,
    videoMedia: p.videoMedia ? toMediaAssetDto(p.videoMedia) : null,
    defaultSets: p.defaultSets,
    defaultRepsMin: p.defaultRepsMin,
    defaultRepsMax: p.defaultRepsMax,
    defaultWeightKg: p.defaultWeightKg,
    defaultDistanceMeters: p.defaultDistanceMeters,
    defaultRestSeconds: p.defaultRestSeconds,
    defaultTempo: p.defaultTempo,
    version: p.version,
    publishedVersion: p.publishedVersion,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    archivedAt: p.archivedAt ? p.archivedAt.toISOString() : null,
    alternatives: p.alternatives,
  };
}

export function toWorkoutPackageSummaryDto(entity: WorkoutPackageEntity): WorkoutPackageSummaryDto {
  const p = entity.props;

  return {
    id: p.id,
    packageCode: p.packageCode,
    slug: p.slug,
    name: p.name,
    description: p.description,
    coverMedia: p.coverMedia ? toMediaAssetDto(p.coverMedia) : null,
    totalWeeks: entity.totalWeeks,
    totalDays: entity.totalDays,
    totalWorkoutDays: entity.totalWorkoutDays,
    totalRestDays: entity.totalRestDays,
    totalExercises: entity.totalExercises,
    totalDurationSeconds: entity.totalDurationSeconds,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function toWorkoutPackageDetailDto(entity: WorkoutPackageEntity): WorkoutPackageDetailDto {
  return {
    ...toWorkoutPackageSummaryDto(entity),
    weeks: entity.props.weekItems.map((weekItem, idx) => {
      const weekNumber = idx + 1;
      const startDayNumber = (weekNumber - 1) * 7 + 1;
      const endDayNumber = weekNumber * 7;
      const week = weekItem.workoutWeek;

      return {
        id: weekItem.id,
        sortOrder: weekNumber,
        weekNumber,
        startDayNumber,
        endDayNumber,
        workoutWeekId: weekItem.workoutWeekId,
        weekName: week.props.name,
        totalDays: week.totalDays,
        totalWorkoutDays: week.totalWorkoutDays,
        totalRestDays: week.totalRestDays,
        totalExercises: week.totalExercises,
        totalDurationSeconds: week.totalDurationSeconds,
        days: week.props.days.map((slot) => ({
          id: slot.id,
          dayPosition: slot.dayPosition,
          packageDayNumber: startDayNumber + slot.dayPosition - 1,
          isRestDay: slot.isRestDay,
          workoutDayId: slot.workoutDayId,
          workoutDay:
            !slot.isRestDay && slot.workoutDay ? toWorkoutDayDetailDto(slot.workoutDay) : null,
        })),
      };
    }),
  };
}

export function toCatalogWorkoutPackageSummaryDto(
  entity: WorkoutPackageEntity,
  _hasPremiumEntitlement = false,
): CatalogWorkoutPackageSummary {
  const p = entity.props;

  return {
    id: p.id,
    packageCode: p.packageCode,
    slug: p.slug,
    title: p.name,
    shortDescription: p.description,
    goal: 'GENERAL_FITNESS',
    difficulty: 'BEGINNER',
    accessType: 'FREE',
    isLocked: false,
    locations: ['HOME', 'GYM'],
    durationDays: entity.totalDays,
    totalWeeks: entity.totalWeeks,
    estimatedMinutesPerDay:
      entity.totalWorkoutDays > 0
        ? Math.max(1, Math.round(entity.totalDurationSeconds / 60 / entity.totalWorkoutDays))
        : null,
    isFeatured: false,
    coverImageUrl: p.coverMediaId ? buildCatalogMediaAccessUrl(p.coverMediaId) : null,
    bannerImageUrl: null,
    categories: [],
    muscleGroups: [],
    publishedRevisionNumber: 1,
    publishedAt: p.updatedAt.toISOString(),
  };
}

export function toCatalogWorkoutPackageDetailDto(
  entity: WorkoutPackageEntity,
  hasPremiumEntitlement = false,
): CatalogWorkoutPackageDetail {
  const summary = toCatalogWorkoutPackageSummaryDto(entity, hasPremiumEntitlement);
  const p = entity.props;

  return {
    ...summary,
    description: p.description,
    weeks: p.weekItems.map((weekItem, idx) => {
      const weekNumber = idx + 1;
      const startDay = (weekNumber - 1) * 7 + 1;
      const week = weekItem.workoutWeek;
      return {
        id: weekItem.id,
        weekNumber,
        title: week.props.name,
        description: null,
        days: week.props.days.map((slot) => {
          const dayExercises =
            !slot.isRestDay && slot.workoutDay ? slot.workoutDay.props.exercises : [];
          const dayDurationMinutes =
            !slot.isRestDay && slot.workoutDay && slot.workoutDay.totalDurationSeconds > 0
              ? Math.max(1, Math.round(slot.workoutDay.totalDurationSeconds / 60))
              : null;

          return {
            id: slot.id,
            weekNumber,
            dayOfWeek: slot.dayPosition,
            overallDayNumber: startDay + slot.dayPosition - 1,
            dayType: slot.isRestDay ? 'REST' : 'WORKOUT',
            title: slot.isRestDay ? 'Rest & Recovery' : (slot.workoutDay?.props.name ?? null),
            description: null,
            focusSummary: null,
            estimatedDurationMinutes: dayDurationMinutes,
            exerciseCount: dayExercises.length,
            exercises: dayExercises.map((exItem) => {
              const ex = exItem.exercise.props;
              return {
                id: exItem.id,
                exerciseId: ex.id,
                exerciseCode: ex.exerciseCode,
                name: ex.name,
                slug: ex.slug,
                phase: 'MAIN_WORKOUT',
                sortOrder: exItem.sortOrder,
                trackingMode: ex.trackingMode,
                thumbnailUrl: ex.thumbnailMediaId
                  ? buildCatalogMediaAccessUrl(ex.thumbnailMediaId)
                  : null,
                videoUrl: ex.videoMediaId ? buildCatalogMediaAccessUrl(ex.videoMediaId) : null,
                sets: ex.defaultSets,
                repsMin: ex.defaultRepsMin,
                repsMax: ex.defaultRepsMax,
                targetWeightKg: ex.defaultWeightKg,
                durationSeconds: ex.defaultDurationSeconds,
                distanceMeters: ex.defaultDistanceMeters,
                restSeconds: ex.defaultRestSeconds,
                tempo: ex.defaultTempo,
                notes: null,
                isOptional: false,
                instructions: ex.instructions,
              };
            }),
          };
        }),
      };
    }),
  };
}

export function toWorkoutDaySummaryDto(entity: WorkoutDayEntity): WorkoutDaySummaryDto {
  const p = entity.props;
  return {
    id: p.id,
    name: p.name,
    totalExercises: entity.totalExercises,
    totalDurationSeconds: entity.totalDurationSeconds,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function toWorkoutDayDetailDto(entity: WorkoutDayEntity): WorkoutDayDetailDto {
  return {
    ...toWorkoutDaySummaryDto(entity),
    exercises: entity.props.exercises.map((item) => ({
      id: item.id,
      exerciseId: item.exerciseId,
      sortOrder: item.sortOrder,
      exercise: toExerciseSummaryDto(item.exercise),
    })),
  };
}

export function toWorkoutWeekSummaryDto(entity: WorkoutWeekEntity): WorkoutWeekSummaryDto {
  const p = entity.props;
  return {
    id: p.id,
    name: p.name,
    totalDays: entity.totalDays,
    totalWorkoutDays: entity.totalWorkoutDays,
    totalRestDays: entity.totalRestDays,
    totalExercises: entity.totalExercises,
    totalDurationSeconds: entity.totalDurationSeconds,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function toWorkoutWeekDetailDto(entity: WorkoutWeekEntity): WorkoutWeekDetailDto {
  return {
    ...toWorkoutWeekSummaryDto(entity),
    days: entity.props.days.map((slot) => ({
      id: slot.id,
      dayPosition: slot.dayPosition,
      isRestDay: slot.isRestDay,
      workoutDayId: slot.workoutDayId,
      workoutDay:
        !slot.isRestDay && slot.workoutDay ? toWorkoutDaySummaryDto(slot.workoutDay) : null,
    })),
  };
}
