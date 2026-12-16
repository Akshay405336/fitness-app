import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Injectable } from '@nestjs/common';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { Prisma } from '@/generated/prisma/client';
import { type WorkoutWeekEntity } from '@/modules/workout/domain/entities/workout-week.entity';
import {
  type ListWorkoutWeeksFilter,
  type WorkoutWeekRepository,
} from '@/modules/workout/domain/repositories/workout-week.repository';

import {
  mapWorkoutWeekFromPrisma,
  type PrismaWorkoutWeekWithDays,
} from '../mappers/workout-week.mapper';
import { WORKOUT_DAY_INCLUDE } from './prisma-workout-day.repository';

export const WORKOUT_WEEK_INCLUDE = {
  days: {
    orderBy: { dayPosition: 'asc' },
    include: {
      workoutDay: {
        include: WORKOUT_DAY_INCLUDE,
      },
    },
  },
} satisfies Prisma.WorkoutWeekInclude;

@Injectable()
export class PrismaWorkoutWeekRepository implements WorkoutWeekRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: DomainTransactionContext): Promise<WorkoutWeekEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const row = await db.workoutWeek.findUnique({
      where: { id },
      include: WORKOUT_WEEK_INCLUDE,
    });
    return row ? mapWorkoutWeekFromPrisma(row as PrismaWorkoutWeekWithDays) : null;
  }

  async findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<WorkoutWeekEntity[]> {
    if (ids.length === 0) return [];
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const rows = await db.workoutWeek.findMany({
      where: { id: { in: Array.from(new Set(ids)) } },
      include: WORKOUT_WEEK_INCLUDE,
    });
    return rows.map((row) => mapWorkoutWeekFromPrisma(row as PrismaWorkoutWeekWithDays));
  }

  async existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.workoutWeek.count({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async list(
    filter: ListWorkoutWeeksFilter,
  ): Promise<{ items: WorkoutWeekEntity[]; total: number }> {
    const where: Prisma.WorkoutWeekWhereInput = {
      ...(filter.search
        ? {
            name: { contains: filter.search, mode: 'insensitive' },
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.workoutWeek.findMany({
        where,
        include: WORKOUT_WEEK_INCLUDE,
        orderBy: [{ [filter.sortBy]: filter.sortOrder }, { name: 'asc' }],
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.workoutWeek.count({ where }),
    ]);

    return {
      items: rows.map((row) => mapWorkoutWeekFromPrisma(row as PrismaWorkoutWeekWithDays)),
      total,
    };
  }

  async save(entity: WorkoutWeekEntity, tx?: DomainTransactionContext): Promise<WorkoutWeekEntity> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const p = entity.props;

    await db.workoutWeek.upsert({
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

    await db.workoutWeekDay.deleteMany({ where: { workoutWeekId: p.id } });
    if (p.days.length > 0) {
      await db.workoutWeekDay.createMany({
        data: p.days.map((slot) => ({
          id: slot.id,
          workoutWeekId: p.id,
          dayPosition: slot.dayPosition,
          isRestDay: slot.isRestDay,
          workoutDayId: slot.isRestDay ? null : slot.workoutDayId,
        })),
      });
    }

    const refreshed = await db.workoutWeek.findUniqueOrThrow({
      where: { id: p.id },
      include: WORKOUT_WEEK_INCLUDE,
    });
    return mapWorkoutWeekFromPrisma(refreshed as PrismaWorkoutWeekWithDays);
  }

  async delete(id: string, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    try {
      await db.workoutWeek.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new BusinessRuleException(
          'Cannot delete workout week because it is still referenced by one or more workout packages.',
          WORKOUT_ERROR_CODES.WORKOUT_WEEK_IN_USE,
        );
      }
      throw error;
    }
  }
}
