import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Injectable } from '@nestjs/common';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { type MasterDataStatus as PrismaMasterDataStatus, Prisma } from '@/generated/prisma/client';
import { type EquipmentEntity } from '@/modules/workout/domain/entities/equipment.entity';
import {
  type EquipmentRepository,
  type ListEquipmentFilter,
} from '@/modules/workout/domain/repositories/equipment.repository';

import { mapEquipmentFromPrisma } from '../mappers/master-data.mapper';

const COUNT_INCLUDE = {
  _count: {
    select: {
      exercises: true,
    },
  },
} as const;

@Injectable()
export class PrismaEquipmentRepository implements EquipmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: DomainTransactionContext): Promise<EquipmentEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const row = await db.equipment.findUnique({
      where: { id },
      include: COUNT_INCLUDE,
    });
    return row ? mapEquipmentFromPrisma(row) : null;
  }

  async findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<EquipmentEntity[]> {
    if (ids.length === 0) return [];
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const rows = await db.equipment.findMany({
      where: { id: { in: ids } },
      include: COUNT_INCLUDE,
    });
    return rows.map(mapEquipmentFromPrisma);
  }

  async existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.equipment.count({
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
    const count = await db.equipment.count({
      where: {
        slug,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async list(filter: ListEquipmentFilter): Promise<{ items: EquipmentEntity[]; total: number }> {
    const where: Prisma.EquipmentWhereInput = {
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

    const orderBy: Prisma.EquipmentOrderByWithRelationInput[] = [
      { [filter.sortBy]: filter.sortOrder },
      { name: 'asc' },
    ];

    const [rows, total] = await Promise.all([
      this.prisma.equipment.findMany({
        where,
        include: COUNT_INCLUDE,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.equipment.count({ where }),
    ]);

    return {
      items: rows.map(mapEquipmentFromPrisma),
      total,
    };
  }

  async save(entity: EquipmentEntity, tx?: DomainTransactionContext): Promise<EquipmentEntity> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const p = entity.props;

    const row = await db.equipment.upsert({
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

    return mapEquipmentFromPrisma(row);
  }

  async delete(id: string, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    try {
      await db.equipment.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new BusinessRuleException(
          'Cannot delete equipment item because it is still referenced by exercises.',
          WORKOUT_ERROR_CODES.EQUIPMENT_IN_USE,
        );
      }
      throw error;
    }
  }
}
