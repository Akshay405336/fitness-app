import { Injectable } from '@nestjs/common';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { type Prisma } from '@/generated/prisma/client';
import { type FoodEntity } from '@/modules/nutrition/domain/entities/food.entity';
import {
  type FoodRepository,
  type ListFoodsFilter,
} from '@/modules/nutrition/domain/repositories/food.repository';

import { mapFoodFromPrisma, type PrismaFoodWithNutrients } from '../mappers/food.mapper';

const FOOD_INCLUDE = {
  nutrientValues: {
    include: {
      nutrient: true,
    },
  },
} satisfies Prisma.FoodInclude;

@Injectable()
export class PrismaFoodRepository implements FoodRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: DomainTransactionContext): Promise<FoodEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const row = await db.food.findUnique({
      where: { id },
      include: FOOD_INCLUDE,
    });
    return row ? mapFoodFromPrisma(row as PrismaFoodWithNutrients) : null;
  }

  async existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.food.count({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async list(filter: ListFoodsFilter): Promise<{ items: FoodEntity[]; total: number }> {
    const where: Prisma.FoodWhereInput = {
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
      this.prisma.food.findMany({
        where,
        include: FOOD_INCLUDE,
        orderBy: [{ [filter.sortBy]: filter.sortOrder }, { name: 'asc' }],
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.food.count({ where }),
    ]);

    return {
      items: rows.map((row) => mapFoodFromPrisma(row as PrismaFoodWithNutrients)),
      total,
    };
  }

  async save(entity: FoodEntity, tx?: DomainTransactionContext): Promise<FoodEntity> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const p = entity.props;

    await db.food.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        name: p.name,
        baseQuantityGrams: p.baseQuantityGrams,
        description: p.description,
        createdByAdminId: p.createdByAdminId,
        updatedByAdminId: p.updatedByAdminId,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      },
      update: {
        name: p.name,
        baseQuantityGrams: p.baseQuantityGrams,
        description: p.description,
        updatedByAdminId: p.updatedByAdminId,
        updatedAt: p.updatedAt,
      },
    });

    await db.foodNutrientValue.deleteMany({ where: { foodId: p.id } });
    if (p.nutrientValues.length > 0) {
      await db.foodNutrientValue.createMany({
        data: p.nutrientValues.map((item) => ({
          id: item.id,
          foodId: p.id,
          nutrientId: item.nutrientId,
          value: item.value,
        })),
      });
    }

    const refreshed = await db.food.findUniqueOrThrow({
      where: { id: p.id },
      include: FOOD_INCLUDE,
    });
    return mapFoodFromPrisma(refreshed as PrismaFoodWithNutrients);
  }

  async delete(id: string, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    await db.food.delete({ where: { id } });
  }
}
