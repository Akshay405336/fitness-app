import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Injectable } from '@nestjs/common';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import {
  type BodyRegion as PrismaBodyRegion,
  type MasterDataStatus as PrismaMasterDataStatus,
  Prisma,
} from '@/generated/prisma/client';
import { type MuscleGroupEntity } from '@/modules/workout/domain/entities/muscle-group.entity';
import {
  type ListMuscleGroupsFilter,
  type MuscleGroupRepository,
} from '@/modules/workout/domain/repositories/muscle-group.repository';

import { mapMuscleGroupFromPrisma } from '../mappers/master-data.mapper';

const COUNT_INCLUDE = {
  _count: {
    select: {
      exercises: true,
      packageRevisions: true,
    },
  },
} as const;

@Injectable()
export class PrismaMuscleGroupRepository implements MuscleGroupRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: DomainTransactionContext): Promise<MuscleGroupEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const row = await db.muscleGroup.findUnique({
      where: { id },
      include: COUNT_INCLUDE,
    });
    return row ? mapMuscleGroupFromPrisma(row) : null;
  }

  async findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<MuscleGroupEntity[]> {
    if (ids.length === 0) return [];
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const rows = await db.muscleGroup.findMany({
      where: { id: { in: ids } },
      include: COUNT_INCLUDE,
    });
    return rows.map(mapMuscleGroupFromPrisma);
  }

  async existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.muscleGroup.count({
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
    const count = await db.muscleGroup.count({
      where: {
        slug,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async list(
    filter: ListMuscleGroupsFilter,
  ): Promise<{ items: MuscleGroupEntity[]; total: number }> {
    const where: Prisma.MuscleGroupWhereInput = {
      ...(filter.status ? { status: filter.status as PrismaMasterDataStatus } : {}),
      ...(filter.bodyRegion ? { bodyRegion: filter.bodyRegion as PrismaBodyRegion } : {}),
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

    const orderBy: Prisma.MuscleGroupOrderByWithRelationInput[] = [
      { [filter.sortBy]: filter.sortOrder },
      { name: 'asc' },
    ];

    const [rows, total] = await Promise.all([
      this.prisma.muscleGroup.findMany({
        where,
        include: COUNT_INCLUDE,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.muscleGroup.count({ where }),
    ]);

    return {
      items: rows.map(mapMuscleGroupFromPrisma),
      total,
    };
  }

  async save(entity: MuscleGroupEntity, tx?: DomainTransactionContext): Promise<MuscleGroupEntity> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const p = entity.props;

    const row = await db.muscleGroup.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        name: p.name,
        slug: p.slug,
        bodyRegion: p.bodyRegion as PrismaBodyRegion,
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
        bodyRegion: p.bodyRegion as PrismaBodyRegion,
        description: p.description,
        displayOrder: p.displayOrder,
        status: p.status as PrismaMasterDataStatus,
        archivedAt: p.archivedAt,
        updatedAt: p.updatedAt,
      },
      include: COUNT_INCLUDE,
    });

    return mapMuscleGroupFromPrisma(row);
  }

  async delete(id: string, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    try {
      await db.muscleGroup.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new BusinessRuleException(
          'Cannot delete muscle group because it is still referenced by exercises or workout packages.',
          WORKOUT_ERROR_CODES.MUSCLE_GROUP_IN_USE,
        );
      }
      throw error;
    }
  }
}
