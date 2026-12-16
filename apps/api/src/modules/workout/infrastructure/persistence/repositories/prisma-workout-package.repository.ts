import { Injectable } from '@nestjs/common';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { type Prisma } from '@/generated/prisma/client';
import { type WorkoutPackageEntity } from '@/modules/workout/domain/entities/workout-package.entity';
import {
  type ListCatalogPackagesFilter,
  type ListWorkoutPackagesFilter,
  type WorkoutPackageRepository,
} from '@/modules/workout/domain/repositories/workout-package.repository';

import {
  mapWorkoutPackageFromPrisma,
  type PrismaWorkoutPackageFull,
} from '../mappers/workout-package.mapper';
import { WORKOUT_WEEK_INCLUDE } from './prisma-workout-week.repository';

const WORKOUT_PACKAGE_INCLUDE = {
  coverMedia: true,
  weekItems: {
    orderBy: { sortOrder: 'asc' },
    include: {
      workoutWeek: {
        include: WORKOUT_WEEK_INCLUDE,
      },
    },
  },
} satisfies Prisma.WorkoutPackageInclude;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class PrismaWorkoutPackageRepository implements WorkoutPackageRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: DomainTransactionContext): Promise<WorkoutPackageEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const row = await db.workoutPackage.findUnique({
      where: { id },
      include: WORKOUT_PACKAGE_INCLUDE,
    });
    return row ? mapWorkoutPackageFromPrisma(row as PrismaWorkoutPackageFull) : null;
  }

  async findPublishedByIdOrSlug(idOrSlug: string): Promise<WorkoutPackageEntity | null> {
    const isUuid = UUID_REGEX.test(idOrSlug);
    const row = await this.prisma.workoutPackage.findFirst({
      where: {
        status: 'PUBLISHED',
        ...(isUuid ? { id: idOrSlug } : { slug: idOrSlug }),
      },
      include: WORKOUT_PACKAGE_INCLUDE,
    });
    return row ? mapWorkoutPackageFromPrisma(row as PrismaWorkoutPackageFull) : null;
  }

  async existsByNameCaseInsensitive(
    name: string,
    excludePackageId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.workoutPackage.count({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludePackageId ? { NOT: { id: excludePackageId } } : {}),
      },
    });
    return count > 0;
  }

  async existsByCodeCaseInsensitive(
    packageCode: string,
    excludePackageId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.workoutPackage.count({
      where: {
        packageCode: { equals: packageCode, mode: 'insensitive' },
        ...(excludePackageId ? { NOT: { id: excludePackageId } } : {}),
      },
    });
    return count > 0;
  }

  async existsBySlug(
    slug: string,
    excludePackageId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const count = await db.workoutPackage.count({
      where: {
        slug,
        ...(excludePackageId ? { NOT: { id: excludePackageId } } : {}),
      },
    });
    return count > 0;
  }

  async list(
    filter: ListWorkoutPackagesFilter,
  ): Promise<{ items: WorkoutPackageEntity[]; total: number }> {
    const where: Prisma.WorkoutPackageWhereInput = {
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
      this.prisma.workoutPackage.findMany({
        where,
        include: WORKOUT_PACKAGE_INCLUDE,
        orderBy: [{ [filter.sortBy]: filter.sortOrder }, { name: 'asc' }],
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.workoutPackage.count({ where }),
    ]);

    return {
      items: rows.map((row) => mapWorkoutPackageFromPrisma(row as PrismaWorkoutPackageFull)),
      total,
    };
  }

  async listPublishedCatalog(
    filter: ListCatalogPackagesFilter,
  ): Promise<{ items: WorkoutPackageEntity[]; total: number }> {
    const where: Prisma.WorkoutPackageWhereInput = {
      status: 'PUBLISHED',
      ...(filter.search
        ? {
            OR: [
              { name: { contains: filter.search, mode: 'insensitive' } },
              { description: { contains: filter.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.WorkoutPackageOrderByWithRelationInput =
      filter.sortBy === 'title'
        ? { name: filter.sortOrder }
        : filter.sortBy === 'publishedAt'
          ? { publishedAt: filter.sortOrder }
          : { updatedAt: filter.sortOrder };

    const [rows, total] = await Promise.all([
      this.prisma.workoutPackage.findMany({
        where,
        include: WORKOUT_PACKAGE_INCLUDE,
        orderBy,
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.workoutPackage.count({ where }),
    ]);

    return {
      items: rows.map((row) => mapWorkoutPackageFromPrisma(row as PrismaWorkoutPackageFull)),
      total,
    };
  }

  async save(
    entity: WorkoutPackageEntity,
    tx?: DomainTransactionContext,
  ): Promise<WorkoutPackageEntity> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const p = entity.props;

    await db.workoutPackage.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        packageCode: p.packageCode,
        slug: p.slug,
        name: p.name,
        description: p.description,
        coverMediaId: p.coverMediaId,
        status: 'PUBLISHED',
        publishedAt: p.createdAt,
        createdByAdminId: p.createdByAdminId,
        updatedByAdminId: p.updatedByAdminId,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      },
      update: {
        name: p.name,
        description: p.description,
        coverMediaId: p.coverMediaId,
        updatedByAdminId: p.updatedByAdminId,
        updatedAt: p.updatedAt,
      },
    });

    await db.workoutPackageWeekItem.deleteMany({ where: { workoutPackageId: p.id } });
    if (p.weekItems.length > 0) {
      await db.workoutPackageWeekItem.createMany({
        data: p.weekItems.map((item, idx) => ({
          id: item.id,
          workoutPackageId: p.id,
          workoutWeekId: item.workoutWeekId,
          sortOrder: idx + 1,
        })),
      });
    }

    const refreshed = await db.workoutPackage.findUniqueOrThrow({
      where: { id: p.id },
      include: WORKOUT_PACKAGE_INCLUDE,
    });
    return mapWorkoutPackageFromPrisma(refreshed as PrismaWorkoutPackageFull);
  }

  async delete(id: string, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    await db.workoutPackage.delete({ where: { id } });
  }
}
