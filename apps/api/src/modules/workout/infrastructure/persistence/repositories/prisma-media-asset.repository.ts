import { Injectable } from '@nestjs/common';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import {
  type MediaAsset,
  type MediaAssetKind as PrismaMediaAssetKind,
  type MediaAssetPurpose as PrismaMediaAssetPurpose,
  type Prisma,
} from '@/generated/prisma/client';
import { MediaAssetEntity } from '@/modules/workout/domain/entities/media-asset.entity';
import {
  type MediaAssetKind,
  type MediaAssetPurpose,
} from '@/modules/workout/domain/enums/workout.enums';
import {
  type ListMediaAssetsFilter,
  type MediaAssetRepository,
} from '@/modules/workout/domain/repositories/media-asset.repository';

const COUNT_INCLUDE = {
  _count: {
    select: {
      exerciseThumbnails: true,
      exerciseVideos: true,
      packageCoversDirect: true,
      packageRevisionCover: true,
      packageRevisionBanner: true,
    },
  },
} as const;

type MediaAssetRow = MediaAsset & {
  _count?: {
    exerciseThumbnails?: number;
    exerciseVideos?: number;
    packageCoversDirect?: number;
    packageRevisionCover?: number;
    packageRevisionBanner?: number;
  };
};

function mapMediaFromPrisma(row: MediaAssetRow): MediaAssetEntity {
  const referenceCount =
    (row._count?.exerciseThumbnails ?? 0) +
    (row._count?.exerciseVideos ?? 0) +
    (row._count?.packageCoversDirect ?? 0) +
    (row._count?.packageRevisionCover ?? 0) +
    (row._count?.packageRevisionBanner ?? 0);

  return MediaAssetEntity.rehydrate({
    id: row.id,
    storageKey: row.storageKey,
    provider: row.provider,
    mediaKind: row.mediaKind as MediaAssetKind,
    purpose: row.purpose as MediaAssetPurpose,
    originalFileName: row.originalFileName,
    mimeType: row.mimeType,
    fileSizeBytes: row.fileSizeBytes,
    checksumSha256: row.checksumSha256,
    width: row.width,
    height: row.height,
    durationSeconds: row.durationSeconds,
    uploadedByAdminId: row.uploadedByAdminId,
    referenceCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

@Injectable()
export class PrismaMediaAssetRepository implements MediaAssetRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: DomainTransactionContext): Promise<MediaAssetEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const row = await db.mediaAsset.findUnique({
      where: { id },
      include: COUNT_INCLUDE,
    });
    return row ? mapMediaFromPrisma(row) : null;
  }

  async findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<MediaAssetEntity[]> {
    if (ids.length === 0) return [];
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const rows = await db.mediaAsset.findMany({
      where: { id: { in: ids } },
      include: COUNT_INCLUDE,
    });
    return rows.map(mapMediaFromPrisma);
  }

  async list(filter: ListMediaAssetsFilter): Promise<{ items: MediaAssetEntity[]; total: number }> {
    const where: Prisma.MediaAssetWhereInput = {
      ...(filter.mediaKind ? { mediaKind: filter.mediaKind as PrismaMediaAssetKind } : {}),
      ...(filter.purpose ? { purpose: filter.purpose as PrismaMediaAssetPurpose } : {}),
      ...(filter.search
        ? {
            OR: [{ originalFileName: { contains: filter.search, mode: 'insensitive' } }],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.mediaAsset.findMany({
        where,
        include: COUNT_INCLUDE,
        orderBy: { [filter.sortBy]: filter.sortOrder },
        skip: (filter.page - 1) * filter.limit,
        take: filter.limit,
      }),
      this.prisma.mediaAsset.count({ where }),
    ]);

    return { items: rows.map(mapMediaFromPrisma), total };
  }

  async save(entity: MediaAssetEntity, tx?: DomainTransactionContext): Promise<MediaAssetEntity> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const p = entity.props;

    const row = await db.mediaAsset.upsert({
      where: { id: p.id },
      create: {
        id: p.id,
        storageKey: p.storageKey,
        provider: p.provider,
        mediaKind: p.mediaKind as PrismaMediaAssetKind,
        purpose: p.purpose as PrismaMediaAssetPurpose,
        originalFileName: p.originalFileName,
        mimeType: p.mimeType,
        fileSizeBytes: p.fileSizeBytes,
        checksumSha256: p.checksumSha256,
        width: p.width,
        height: p.height,
        durationSeconds: p.durationSeconds,
        uploadedByAdminId: p.uploadedByAdminId,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      },
      update: {
        width: p.width,
        height: p.height,
        durationSeconds: p.durationSeconds,
        updatedAt: p.updatedAt,
      },
      include: COUNT_INCLUDE,
    });

    return mapMediaFromPrisma(row);
  }

  async delete(id: string, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    await db.mediaAsset.delete({ where: { id } });
  }

  async isPublishedPublicCatalogAsset(
    id: string,
  ): Promise<'ALLOWED' | 'PREMIUM_LOCKED' | 'NOT_PUBLIC'> {
    // Public catalog allows cover/banner images on published packages and thumbnails/videos for FREE published packages.
    const publishedCoverOrBanner = await this.prisma.workoutPackageRevision.count({
      where: {
        revisionStatus: 'PUBLISHED',
        package: { status: 'PUBLISHED' },
        OR: [{ coverMediaId: id }, { bannerMediaId: id }],
      },
    });
    if (publishedCoverOrBanner > 0) {
      return 'ALLOWED';
    }

    const freeExerciseMedia = await this.prisma.workoutPackageDayExercise.count({
      where: {
        revision: {
          revisionStatus: 'PUBLISHED',
          accessType: 'FREE',
          package: { status: 'PUBLISHED' },
        },
        exercise: {
          OR: [{ thumbnailMediaId: id }, { videoMediaId: id }],
        },
      },
    });
    if (freeExerciseMedia > 0) {
      return 'ALLOWED';
    }

    const premiumOnlyMedia = await this.prisma.workoutPackageDayExercise.count({
      where: {
        revision: {
          revisionStatus: 'PUBLISHED',
          accessType: 'PREMIUM',
          package: { status: 'PUBLISHED' },
        },
        exercise: {
          OR: [{ thumbnailMediaId: id }, { videoMediaId: id }],
        },
      },
    });
    if (premiumOnlyMedia > 0) {
      return 'PREMIUM_LOCKED';
    }

    return 'NOT_PUBLIC';
  }
}
