import {
  type Equipment,
  type Exercise,
  type ExerciseAlternative,
  type ExerciseCategory,
  type ExerciseEquipment,
  type ExerciseMuscleGroup,
  type MediaAsset,
  type MuscleGroup,
  type WorkoutCategory,
} from '@/generated/prisma/client';
import {
  ExerciseEntity,
  type ExerciseInstructionStep,
} from '@/modules/workout/domain/entities/exercise.entity';
import { MediaAssetEntity } from '@/modules/workout/domain/entities/media-asset.entity';
import {
  type ContentPublishStatus,
  type ExerciseTrackingMode,
  type MediaAssetKind,
  type MediaAssetPurpose,
  type MuscleGroupRole,
  type WorkoutDifficulty,
  type WorkoutLocation,
} from '@/modules/workout/domain/enums/workout.enums';

export type PrismaExerciseWithRelations = Exercise & {
  thumbnailMedia: MediaAsset | null;
  videoMedia: MediaAsset | null;
  categories: Array<ExerciseCategory & { category: WorkoutCategory }>;
  muscleGroups: Array<ExerciseMuscleGroup & { muscleGroup: MuscleGroup }>;
  equipment: Array<ExerciseEquipment & { equipment: Equipment }>;
  alternatives: Array<
    ExerciseAlternative & {
      alternativeExercise: {
        id: string;
        exerciseCode: string;
        name: string;
        slug: string;
        difficulty: string;
        trackingMode: string;
        status: string;
      };
    }
  >;
  _count?: {
    dayAssignments?: number;
    standaloneDayAssignments?: number;
  };
};

function mapMediaEntity(row: MediaAsset | null): MediaAssetEntity | null {
  if (!row) return null;
  return MediaAssetEntity.rehydrate({
    id: row.id,
    storageKey: row.storageKey,
    provider: row.provider,
    mediaKind: row.mediaKind as MediaAssetKind,
    purpose: row.purpose as MediaAssetPurpose,
    originalFileName: row.originalFileName,
    mimeType: row.mimeType,
    fileSizeBytes: row.fileSizeBytes,
    checksumSha256: row.checksumSha256,
    width: row.width,
    height: row.height,
    durationSeconds: row.durationSeconds,
    uploadedByAdminId: row.uploadedByAdminId,
    referenceCount: 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export function mapExerciseFromPrisma(row: PrismaExerciseWithRelations): ExerciseEntity {
  const instructionsRaw = Array.isArray(row.instructions)
    ? (row.instructions as unknown as ExerciseInstructionStep[])
    : [];

  return ExerciseEntity.rehydrate({
    id: row.id,
    exerciseCode: row.exerciseCode,
    name: row.name,
    slug: row.slug,
    shortDescription: row.shortDescription,
    description: row.description,
    categoryLabel: row.categoryLabel,
    targetMusclesLabel: row.targetMusclesLabel,
    equipmentLabel: row.equipmentLabel,
    focusAreas: row.focusAreas,
    difficulty: row.difficulty as WorkoutDifficulty,
    locations: row.locations as WorkoutLocation[],
    trackingMode: row.trackingMode as ExerciseTrackingMode,
    howToPerform: row.howToPerform,
    commonMistakes: row.commonMistakes,
    instructions: instructionsRaw,
    safetyNotes: row.safetyNotes,
    thumbnailMediaId: row.thumbnailMediaId,
    thumbnailMedia: mapMediaEntity(row.thumbnailMedia),
    videoMediaId: row.videoMediaId,
    videoMedia: mapMediaEntity(row.videoMedia),
    defaultSets: row.defaultSets,
    defaultRepsMin: row.defaultRepsMin,
    defaultRepsMax: row.defaultRepsMax,
    defaultWeightKg: row.defaultWeightKg !== null ? Number(row.defaultWeightKg) : null,
    defaultDurationSeconds: row.defaultDurationSeconds,
    defaultDistanceMeters:
      row.defaultDistanceMeters !== null ? Number(row.defaultDistanceMeters) : null,
    defaultRestSeconds: row.defaultRestSeconds,
    defaultTempo: row.defaultTempo,
    status: row.status as ContentPublishStatus,
    version: row.version,
    publishedVersion: row.publishedVersion,
    publishedSnapshot:
      row.publishedSnapshot && typeof row.publishedSnapshot === 'object'
        ? (row.publishedSnapshot as Record<string, unknown>)
        : null,
    publishedAt: row.publishedAt,
    archivedAt: row.archivedAt,
    categories: row.categories.map((c) => ({
      id: c.category.id,
      name: c.category.name,
      slug: c.category.slug,
    })),
    muscleGroups: row.muscleGroups.map((m) => ({
      id: m.muscleGroup.id,
      name: m.muscleGroup.name,
      slug: m.muscleGroup.slug,
      bodyRegion: m.muscleGroup.bodyRegion,
      role: m.role as MuscleGroupRole,
    })),
    equipment: row.equipment.map((e) => ({
      id: e.equipment.id,
      name: e.equipment.name,
      slug: e.equipment.slug,
    })),
    alternatives: row.alternatives
      .slice()
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((alt) => ({
        id: alt.alternativeExercise.id,
        exerciseCode: alt.alternativeExercise.exerciseCode,
        name: alt.alternativeExercise.name,
        slug: alt.alternativeExercise.slug,
        difficulty: alt.alternativeExercise.difficulty as WorkoutDifficulty,
        trackingMode: alt.alternativeExercise.trackingMode as ExerciseTrackingMode,
        status: alt.alternativeExercise.status as ContentPublishStatus,
        displayOrder: alt.displayOrder,
        note: alt.note,
      })),
    packageUsageCount: row._count?.dayAssignments ?? 0,
    workoutDayUsageCount: row._count?.standaloneDayAssignments ?? 0,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
