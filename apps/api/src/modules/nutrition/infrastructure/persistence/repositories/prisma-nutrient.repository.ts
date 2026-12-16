import { NUTRITION_ERROR_CODES } from '@fitness/contracts';
import { Injectable } from '@nestjs/common';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { type NutrientUnit as PrismaNutrientUnit, Prisma } from '@/generated/prisma/client';
import { type NutrientEntity } from '@/modules/nutrition/domain/entities/nutrient.entity';
import {
  type ListNutrientsFilter,
  type NutrientRepository,
} from '@/modules/nutrition/domain/repositories/nutrient.repository';

import { mapNutrientFromPrisma, type PrismaNutrientWithCount } from '../mappers/nutrient.mapper';

const NUTRIENT_COUNT_INCLUDE = {
  _count: {
    select: {
      foodValues: true,
    },
  },
} satisfies Prisma.NutrientInclude;

@Injectable()
export class PrismaNutrientRepository implements NutrientRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: DomainTransactionContext): Promise<NutrientEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const row = await db.nutrient.findUnique({
      where: { id },
      include: NUTRIENT_COUNT_INCLUDE,
    });
    return row ? mapNutrientFromPrisma(row as PrismaNutrientWithCount) : null;
  }

  async findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<NutrientEntity[]> {
    if (ids.length === 0) return [];
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const rows = await db.nutrient.findMany({
      where: { id: { in: Array.from(new Set(ids)) } },
      include: NUTRIENT_COUNT_INCLUDE,
    });
    return rows.map((row) => mapNutrientFromPrisma(row as PrismaNutrientWithCount));
  }

  async existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.nutrient.count({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async existsByCode(
    code: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.nutrient.count({
      where: {
        code,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async list(filter: ListNutrientsFilter): Promise<{ items: NutrientEntity[]; total: number }> {
    const where: Prisma.NutrientWhereInput = {
      ...(filter.search
        ? {
            OR: [
              { name: { contains: filter.search, mode: 'insensitive' } },
              { description: { contains: filter.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.nutrient.findMany({
        where,
        include: NUTRIENT_COUNT_INCLUDE,
        orderBy: [{ [filter.sortBy]: filter.sortOrder }, { name: 'asc' }],
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.nutrient.count({ where }),
    ]);

    return {
      items: rows.map((row) => mapNutrientFromPrisma(row as PrismaNutrientWithCount)),
      total,
    };
  }

  async save(entity: NutrientEntity, tx?: DomainTransactionContext): Promise<NutrientEntity> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const p = entity.props;

    const saved = await db.nutrient.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        code: p.code,
        name: p.name,
        unit: p.unit as PrismaNutrientUnit,
        description: p.description,
        createdByAdminId: p.createdByAdminId,
        updatedByAdminId: p.updatedByAdminId,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      },
      update: {
        name: p.name,
        unit: p.unit as PrismaNutrientUnit,
        description: p.description,
        updatedByAdminId: p.updatedByAdminId,
        updatedAt: p.updatedAt,
      },
      include: NUTRIENT_COUNT_INCLUDE,
    });

    return mapNutrientFromPrisma(saved as PrismaNutrientWithCount);
  }

  async delete(id: string, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    try {
      await db.nutrient.delete({ where: { id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new BusinessRuleException(
          'Cannot delete nutrient because it is currently referenced by one or more food items.',
          NUTRITION_ERROR_CODES.NUTRIENT_IN_USE,
        );
      }
      throw error;
    }
  }
}
