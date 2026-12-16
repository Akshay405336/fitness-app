import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Injectable } from '@nestjs/common';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { type MasterDataStatus as PrismaMasterDataStatus, Prisma } from '@/generated/prisma/client';
import { type WorkoutCategoryEntity } from '@/modules/workout/domain/entities/workout-category.entity';
import {
  type ListWorkoutCategoriesFilter,
  type WorkoutCategoryRepository,
} from '@/modules/workout/domain/repositories/workout-category.repository';

import { mapWorkoutCategoryFromPrisma } from '../mappers/master-data.mapper';

const COUNT_INCLUDE = {
  _count: {
    select: {
      exercises: true,
      packageRevisions: true,
    },
  },
} as const;

@Injectable()
export class PrismaWorkoutCategoryRepository implements WorkoutCategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: DomainTransactionContext): Promise<WorkoutCategoryEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const row = await db.workoutCategory.findUnique({
      where: { id },
      include: COUNT_INCLUDE,
    });
    return row ? mapWorkoutCategoryFromPrisma(row) : null;
  }

  async findManyByIds(
    ids: string[],
    tx?: DomainTransactionContext,
  ): Promise<WorkoutCategoryEntity[]> {
    if (ids.length === 0) return [];
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const rows = await db.workoutCategory.findMany({
      where: { id: { in: ids } },
      include: COUNT_INCLUDE,
    });
    return rows.map(mapWorkoutCategoryFromPrisma);
  }

  async existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.workoutCategory.count({
      where: {
        name: { equals: name, mode: 'insensitive' },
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
    const count = await db.workoutCategory.count({
      where: {
        slug,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async list(
    filter: ListWorkoutCategoriesFilter,
  ): Promise<{ items: WorkoutCategoryEntity[]; total: number }> {
    const where: Prisma.WorkoutCategoryWhereInput = {
      ...(filter.status ? { status: filter.status as PrismaMasterDataStatus } : {}),
      ...(filter.search
        ? {
            OR: [
              { name: { contains: filter.search, mode: 'insensitive' } },
              { slug: { contains: filter.search, mode: 'insensitive' } },
              { description: { contains: filter.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.WorkoutCategoryOrderByWithRelationInput[] = [
      { [filter.sortBy]: filter.sortOrder },
      { name: 'asc' },
    ];

    const [rows, total] = await Promise.all([
      this.prisma.workoutCategory.findMany({
        where,
        include: COUNT_INCLUDE,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.workoutCategory.count({ where }),
    ]);

    return {
      items: rows.map(mapWorkoutCategoryFromPrisma),
      total,
    };
  }

  async save(
    entity: WorkoutCategoryEntity,
    tx?: DomainTransactionContext,
  ): Promise<WorkoutCategoryEntity> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const p = entity.props;

    const row = await db.workoutCategory.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        displayOrder: p.displayOrder,
        status: p.status as PrismaMasterDataStatus,
        archivedAt: p.archivedAt,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      },
      update: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        displayOrder: p.displayOrder,
        status: p.status as PrismaMasterDataStatus,
        archivedAt: p.archivedAt,
        updatedAt: p.updatedAt,
      },
      include: COUNT_INCLUDE,
    });

    return mapWorkoutCategoryFromPrisma(row);
  }

  async delete(id: string, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    try {
      await db.workoutCategory.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new BusinessRuleException(
          'Cannot delete workout category because it is still referenced by exercises or workout packages.',
          WORKOUT_ERROR_CODES.CATEGORY_IN_USE,
        );
      }
      throw error;
    }
  }
}
