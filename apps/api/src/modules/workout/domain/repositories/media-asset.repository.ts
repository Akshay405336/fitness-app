import { type SortDirection } from '@fitness/contracts';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type MediaAssetEntity } from '../entities/media-asset.entity';
import { type MediaAssetKind, type MediaAssetPurpose } from '../enums/workout.enums';

export const MEDIA_ASSET_REPOSITORY = Symbol('MEDIA_ASSET_REPOSITORY');

export interface ListMediaAssetsFilter {
  page: number;
  limit: number;
  search?: string;
  mediaKind?: MediaAssetKind;
  purpose?: MediaAssetPurpose;
  sortBy: 'createdAt' | 'originalFileName' | 'fileSizeBytes';
  sortOrder: SortDirection;
}

export interface MediaAssetRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<MediaAssetEntity | null>;
  findManyByIds(ids: string[], tx?: DomainTransactionContext): Promise<MediaAssetEntity[]>;
  list(filter: ListMediaAssetsFilter): Promise<{ items: MediaAssetEntity[]; total: number }>;
  save(entity: MediaAssetEntity, tx?: DomainTransactionContext): Promise<MediaAssetEntity>;
  delete(id: string, tx?: DomainTransactionContext): Promise<void>;
  isPublishedPublicCatalogAsset(id: string): Promise<'ALLOWED' | 'PREMIUM_LOCKED' | 'NOT_PUBLIC'>;
}
