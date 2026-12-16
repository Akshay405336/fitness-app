import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Injectable } from '@nestjs/common';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { Prisma } from '@/generated/prisma/client';
import { type WorkoutDayEntity } from '@/modules/workout/domain/entities/workout-day.entity';
import {
  type ListWorkoutDaysFilter,
  type WorkoutDayRepository,
} from '@/modules/workout/domain/repositories/workout-day.repository';

import {
  mapWorkoutDayFromPrisma,
  type PrismaWorkoutDayWithExercises,
} from '../mappers/workout-day.mapper';

export const WORKOUT_DAY_INCLUDE = {
  exercises: {
    orderBy: { sortOrder: 'asc' },
    include: {
      exercise: {
        include: {
          thumbnailMedia: true,
          videoMedia: true,
          categories: { include: { category: true } },
          muscleGroups: { include: { muscleGroup: true } },
          equipment: { include: { equipment: true } },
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
        },
      },
    },
  },
} satisfies Prisma.WorkoutDayInclude;

@Injectable()
export class PrismaWorkoutDayRepository implements WorkoutDayRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: DomainTransactionContext): Promise<WorkoutDayEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const row = await db.workoutDay.findUnique({
      where: { id },
      include: WORKOUT_DAY_INCLUDE,
    });
    return row ? mapWorkoutDayFromPrisma(row as PrismaWorkoutDayWithExercises) : null;
  }

  async findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<WorkoutDayEntity[]> {
    const uniqueIds = Array.from(new Set(ids));
    if (uniqueIds.length === 0) return [];
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const rows = await db.workoutDay.findMany({
      where: { id: { in: uniqueIds } },
      include: WORKOUT_DAY_INCLUDE,
    });
    return rows.map((row) => mapWorkoutDayFromPrisma(row as PrismaWorkoutDayWithExercises));
  }

  async existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.workoutDay.count({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async list(filter: ListWorkoutDaysFilter): Promise<{ items: WorkoutDayEntity[]; total: number }> {
    const where: Prisma.WorkoutDayWhereInput = {
      ...(filter.search
        ? {
            name: { contains: filter.search, mode: 'insensitive' },
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.workoutDay.findMany({
        where,
        include: WORKOUT_DAY_INCLUDE,
        orderBy: [{ [filter.sortBy]: filter.sortOrder }, { name: 'asc' }],
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.workoutDay.count({ where }),
    ]);

    return {
      items: rows.map((row) => mapWorkoutDayFromPrisma(row as PrismaWorkoutDayWithExercises)),
      total,
    };
  }

  async save(entity: WorkoutDayEntity, tx?: DomainTransactionContext): Promise<WorkoutDayEntity> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const p = entity.props;

    await db.workoutDay.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        name: p.name,
        createdByAdminId: p.createdByAdminId,
        updatedByAdminId: p.updatedByAdminId,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      },
      update: {
        name: p.name,
        updatedByAdminId: p.updatedByAdminId,
        updatedAt: p.updatedAt,
      },
    });

    await db.workoutDayExercise.deleteMany({ where: { workoutDayId: p.id } });
    if (p.exercises.length > 0) {
      await db.workoutDayExercise.createMany({
        data: p.exercises.map((item, idx) => ({
          id: item.id,
          workoutDayId: p.id,
          exerciseId: item.exerciseId,
          sortOrder: idx + 1,
        })),
      });
    }

    const refreshed = await db.workoutDay.findUniqueOrThrow({
      where: { id: p.id },
      include: WORKOUT_DAY_INCLUDE,
    });
    return mapWorkoutDayFromPrisma(refreshed as PrismaWorkoutDayWithExercises);
  }

  async delete(id: string, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    try {
      await db.workoutDay.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new BusinessRuleException(
          'Cannot delete workout day because it is still referenced by one or more workout weeks.',
          WORKOUT_ERROR_CODES.WORKOUT_DAY_IN_USE,
        );
      }
      throw error;
    }
  }
}
