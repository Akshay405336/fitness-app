import { type ExerciseUsagePackageDto, WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Injectable } from '@nestjs/common';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import {
  type ContentPublishStatus as PrismaContentPublishStatus,
  type ExerciseTrackingMode as PrismaExerciseTrackingMode,
  type MuscleGroupRole as PrismaMuscleGroupRole,
  Prisma,
  type WorkoutDifficulty as PrismaWorkoutDifficulty,
  type WorkoutLocation as PrismaWorkoutLocation,
} from '@/generated/prisma/client';
import { type ExerciseEntity } from '@/modules/workout/domain/entities/exercise.entity';
import {
  type ExerciseRepository,
  type ListExercisesFilter,
} from '@/modules/workout/domain/repositories/exercise.repository';

import {
  mapExerciseFromPrisma,
  type PrismaExerciseWithRelations,
} from '../mappers/exercise.mapper';

const EXERCISE_INCLUDE = {
  thumbnailMedia: true,
  videoMedia: true,
  categories: {
    include: {
      category: true,
    },
  },
  muscleGroups: {
    include: {
      muscleGroup: true,
    },
  },
  equipment: {
    include: {
      equipment: true,
    },
  },
  alternatives: {
    orderBy: { displayOrder: 'asc' },
    include: {
      alternativeExercise: {
        select: {
          id: true,
          exerciseCode: true,
          name: true,
          slug: true,
          difficulty: true,
          trackingMode: true,
          status: true,
        },
      },
    },
  },
  _count: {
    select: {
      dayAssignments: true,
      standaloneDayAssignments: true,
    },
  },
} satisfies Prisma.ExerciseInclude;

@Injectable()
export class PrismaExerciseRepository implements ExerciseRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: DomainTransactionContext): Promise<ExerciseEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const row = await db.exercise.findUnique({
      where: { id },
      include: EXERCISE_INCLUDE,
    });
    return row ? mapExerciseFromPrisma(row as PrismaExerciseWithRelations) : null;
  }

  async findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<ExerciseEntity[]> {
    const uniqueIds = Array.from(new Set(ids));
    if (uniqueIds.length === 0) return [];
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const rows = await db.exercise.findMany({
      where: { id: { in: uniqueIds } },
      include: EXERCISE_INCLUDE,
    });
    return rows.map((row) => mapExerciseFromPrisma(row as PrismaExerciseWithRelations));
  }

  async existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.exercise.count({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async existsByCodeCaseInsensitive(
    exerciseCode: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.exercise.count({
      where: {
        exerciseCode: { equals: exerciseCode, mode: 'insensitive' },
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async existsBySlug(
    slug: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.exercise.count({
      where: {
        slug,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async list(filter: ListExercisesFilter): Promise<{ items: ExerciseEntity[]; total: number }> {
    const where: Prisma.ExerciseWhereInput = {
      ...(filter.status ? { status: filter.status as PrismaContentPublishStatus } : {}),
      ...(filter.difficulty ? { difficulty: filter.difficulty as PrismaWorkoutDifficulty } : {}),
      ...(filter.trackingMode
        ? { trackingMode: filter.trackingMode as PrismaExerciseTrackingMode }
        : {}),
      ...(filter.location ? { locations: { has: filter.location as PrismaWorkoutLocation } } : {}),
      ...(filter.categoryId ? { categories: { some: { categoryId: filter.categoryId } } } : {}),
      ...(filter.muscleGroupId
        ? { muscleGroups: { some: { muscleGroupId: filter.muscleGroupId } } }
        : {}),
      ...(filter.equipmentId ? { equipment: { some: { equipmentId: filter.equipmentId } } } : {}),
      ...(filter.bodyweightOnly === true ? { equipment: { none: {} } } : {}),
      ...(filter.search
        ? {
            OR: [
              { name: { contains: filter.search, mode: 'insensitive' } },
              { exerciseCode: { contains: filter.search, mode: 'insensitive' } },
              { slug: { contains: filter.search, mode: 'insensitive' } },
              { shortDescription: { contains: filter.search, mode: 'insensitive' } },
              { focusAreas: { contains: filter.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.exercise.findMany({
        where,
        include: EXERCISE_INCLUDE,
        orderBy: [{ [filter.sortBy]: filter.sortOrder }, { name: 'asc' }],
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.exercise.count({ where }),
    ]);

    return {
      items: rows.map((row) => mapExerciseFromPrisma(row as PrismaExerciseWithRelations)),
      total,
    };
  }

  async save(entity: ExerciseEntity, tx?: DomainTransactionContext): Promise<ExerciseEntity> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const p = entity.props;

    await db.exercise.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        exerciseCode: p.exerciseCode,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription,
        description: p.description,
        categoryLabel: p.categoryLabel,
        targetMusclesLabel: p.targetMusclesLabel,
        equipmentLabel: p.equipmentLabel,
        focusAreas: p.focusAreas,
        difficulty: p.difficulty as PrismaWorkoutDifficulty,
        locations: p.locations as PrismaWorkoutLocation[],
        trackingMode: p.trackingMode as PrismaExerciseTrackingMode,
        howToPerform: p.howToPerform,
        commonMistakes: p.commonMistakes,
        instructions: p.instructions as unknown as Prisma.InputJsonValue,
        safetyNotes: p.safetyNotes,
        thumbnailMediaId: p.thumbnailMediaId,
        videoMediaId: p.videoMediaId,
        defaultSets: p.defaultSets,
        defaultRepsMin: p.defaultRepsMin,
        defaultRepsMax: p.defaultRepsMax,
        defaultWeightKg: p.defaultWeightKg !== null ? new Prisma.Decimal(p.defaultWeightKg) : null,
        defaultDurationSeconds: p.defaultDurationSeconds,
        defaultDistanceMeters:
          p.defaultDistanceMeters !== null ? new Prisma.Decimal(p.defaultDistanceMeters) : null,
        defaultRestSeconds: p.defaultRestSeconds,
        defaultTempo: p.defaultTempo,
        status: p.status as PrismaContentPublishStatus,
        version: p.version,
        publishedVersion: p.publishedVersion,
        publishedSnapshot:
          p.publishedSnapshot !== null
            ? (p.publishedSnapshot as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        publishedAt: p.publishedAt,
        archivedAt: p.archivedAt,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      },
      update: {
        exerciseCode: p.exerciseCode,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription,
        description: p.description,
        categoryLabel: p.categoryLabel,
        targetMusclesLabel: p.targetMusclesLabel,
        equipmentLabel: p.equipmentLabel,
        focusAreas: p.focusAreas,
        difficulty: p.difficulty as PrismaWorkoutDifficulty,
        locations: p.locations as PrismaWorkoutLocation[],
        trackingMode: p.trackingMode as PrismaExerciseTrackingMode,
        howToPerform: p.howToPerform,
        commonMistakes: p.commonMistakes,
        instructions: p.instructions as unknown as Prisma.InputJsonValue,
        safetyNotes: p.safetyNotes,
        thumbnailMediaId: p.thumbnailMediaId,
        videoMediaId: p.videoMediaId,
        defaultSets: p.defaultSets,
        defaultRepsMin: p.defaultRepsMin,
        defaultRepsMax: p.defaultRepsMax,
        defaultWeightKg: p.defaultWeightKg !== null ? new Prisma.Decimal(p.defaultWeightKg) : null,
        defaultDurationSeconds: p.defaultDurationSeconds,
        defaultDistanceMeters:
          p.defaultDistanceMeters !== null ? new Prisma.Decimal(p.defaultDistanceMeters) : null,
        defaultRestSeconds: p.defaultRestSeconds,
        defaultTempo: p.defaultTempo,
        status: p.status as PrismaContentPublishStatus,
        version: p.version,
        publishedVersion: p.publishedVersion,
        publishedSnapshot:
          p.publishedSnapshot !== null
            ? (p.publishedSnapshot as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        publishedAt: p.publishedAt,
        archivedAt: p.archivedAt,
        updatedAt: p.updatedAt,
      },
    });

    await db.exerciseCategory.deleteMany({ where: { exerciseId: p.id } });
    if (p.categories.length > 0) {
      await db.exerciseCategory.createMany({
        data: p.categories.map((cat) => ({ exerciseId: p.id, categoryId: cat.id })),
      });
    }

    await db.exerciseMuscleGroup.deleteMany({ where: { exerciseId: p.id } });
    if (p.muscleGroups.length > 0) {
      await db.exerciseMuscleGroup.createMany({
        data: p.muscleGroups.map((m) => ({
          exerciseId: p.id,
          muscleGroupId: m.id,
          role: m.role as PrismaMuscleGroupRole,
        })),
      });
    }

    await db.exerciseEquipment.deleteMany({ where: { exerciseId: p.id } });
    if (p.equipment.length > 0) {
      await db.exerciseEquipment.createMany({
        data: p.equipment.map((eq) => ({ exerciseId: p.id, equipmentId: eq.id })),
      });
    }

    await db.exerciseAlternative.deleteMany({ where: { exerciseId: p.id } });
    if (p.alternatives.length > 0) {
      await db.exerciseAlternative.createMany({
        data: p.alternatives.map((alt) => ({
          exerciseId: p.id,
          alternativeExerciseId: alt.id,
          displayOrder: alt.displayOrder,
          note: alt.note,
        })),
      });
    }

    const refreshed = await db.exercise.findUniqueOrThrow({
      where: { id: p.id },
      include: EXERCISE_INCLUDE,
    });
    return mapExerciseFromPrisma(refreshed as PrismaExerciseWithRelations);
  }

  async delete(id: string, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    try {
      await db.exercise.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new BusinessRuleException(
          'Cannot delete exercise because it is still being used by one or more workout days or packages.',
          WORKOUT_ERROR_CODES.EXERCISE_IN_USE,
        );
      }
      throw error;
    }
  }

  async findPackageUsages(exerciseId: string): Promise<ExerciseUsagePackageDto[]> {
    const assignments = await this.prisma.workoutPackageDayExercise.findMany({
      where: { exerciseId },
      include: {
        day: true,
        revision: {
          include: {
            package: true,
          },
        },
      },
      orderBy: [{ revision: { packageId: 'asc' } }, { day: { overallDayNumber: 'asc' } }],
    });

    const grouped = new Map<string, ExerciseUsagePackageDto>();
    for (const item of assignments) {
      const key = `${item.revision.packageId}:${item.revision.id}`;
      let entry = grouped.get(key);
      if (!entry) {
        entry = {
          packageId: item.revision.package.id,
          packageCode: item.revision.package.packageCode,
          packageTitle: item.revision.title,
          packageStatus: item.revision.package.status,
          revisionNumber: item.revision.revisionNumber,
          revisionStatus: item.revision.revisionStatus,
          occurrences: [],
        };
        grouped.set(key, entry);
      }
      entry.occurrences.push({
        weekNumber: item.day.weekNumber,
        dayOfWeek: item.day.dayOfWeek,
        overallDayNumber: item.day.overallDayNumber,
        dayTitle: item.day.title,
        phase: item.phase,
      });
    }

    return Array.from(grouped.values());
  }
}
