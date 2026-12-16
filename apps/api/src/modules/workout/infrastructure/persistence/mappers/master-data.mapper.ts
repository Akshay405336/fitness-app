import { type Equipment, type MuscleGroup, type WorkoutCategory } from '@/generated/prisma/client';
import { EquipmentEntity } from '@/modules/workout/domain/entities/equipment.entity';
import { MuscleGroupEntity } from '@/modules/workout/domain/entities/muscle-group.entity';
import { WorkoutCategoryEntity } from '@/modules/workout/domain/entities/workout-category.entity';
import { BodyRegion, MasterDataStatus } from '@/modules/workout/domain/enums/workout.enums';

export function mapWorkoutCategoryFromPrisma(
  row: WorkoutCategory & {
    _count?: { exercises?: number; packageRevisions?: number };
  },
): WorkoutCategoryEntity {
  return WorkoutCategoryEntity.rehydrate({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    displayOrder: row.displayOrder,
    status: row.status as MasterDataStatus,
    archivedAt: row.archivedAt,
    exerciseCount: row._count?.exercises ?? 0,
    packageCount: row._count?.packageRevisions ?? 0,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export function mapMuscleGroupFromPrisma(
  row: MuscleGroup & {
    _count?: { exercises?: number; packageRevisions?: number };
  },
): MuscleGroupEntity {
  return MuscleGroupEntity.rehydrate({
    id: row.id,
    name: row.name,
    slug: row.slug,
    bodyRegion: row.bodyRegion as BodyRegion,
    description: row.description,
    displayOrder: row.displayOrder,
    status: row.status as MasterDataStatus,
    archivedAt: row.archivedAt,
    exerciseCount: row._count?.exercises ?? 0,
    packageCount: row._count?.packageRevisions ?? 0,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export function mapEquipmentFromPrisma(
  row: Equipment & {
    _count?: { exercises?: number };
  },
): EquipmentEntity {
  return EquipmentEntity.rehydrate({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    displayOrder: row.displayOrder,
    status: row.status as MasterDataStatus,
    archivedAt: row.archivedAt,
    exerciseCount: row._count?.exercises ?? 0,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
