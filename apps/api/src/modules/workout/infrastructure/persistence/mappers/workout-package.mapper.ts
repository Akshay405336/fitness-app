import {
  type MediaAsset,
  type WorkoutPackage,
  type WorkoutPackageWeekItem,
} from '@/generated/prisma/client';
import { MediaAssetEntity } from '@/modules/workout/domain/entities/media-asset.entity';
import { WorkoutPackageEntity } from '@/modules/workout/domain/entities/workout-package.entity';
import {
  type MediaAssetKind,
  type MediaAssetPurpose,
} from '@/modules/workout/domain/enums/workout.enums';

import { mapWorkoutWeekFromPrisma, type PrismaWorkoutWeekWithDays } from './workout-week.mapper';

export type PrismaWorkoutPackageFull = WorkoutPackage & {
  coverMedia: MediaAsset | null;
  weekItems: Array<
    WorkoutPackageWeekItem & {
      workoutWeek: PrismaWorkoutWeekWithDays;
    }
  >;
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

export function mapWorkoutPackageFromPrisma(row: PrismaWorkoutPackageFull): WorkoutPackageEntity {
  return WorkoutPackageEntity.rehydrate({
    id: row.id,
    packageCode: row.packageCode,
    slug: row.slug,
    name: row.name ?? row.slug,
    description: row.description,
    coverMediaId: row.coverMediaId,
    coverMedia: mapMediaEntity(row.coverMedia),
    weekItems: row.weekItems.map((item) => ({
      id: item.id,
      sortOrder: item.sortOrder,
      workoutWeekId: item.workoutWeekId,
      workoutWeek: mapWorkoutWeekFromPrisma(item.workoutWeek),
    })),
    createdByAdminId: row.createdByAdminId,
    updatedByAdminId: row.updatedByAdminId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
