import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toMediaAssetDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  MEDIA_ASSET_REPOSITORY,
  type MediaAssetRepository,
} from '@/modules/workout/domain/repositories/media-asset.repository';

import { ListMediaAssetsQuery } from './list-media-assets.query';
import { type ListMediaAssetsResult } from './list-media-assets.result';

const ALLOWED_SORTS = ['createdAt', 'originalFileName', 'fileSizeBytes'] as const;

@QueryHandler(ListMediaAssetsQuery)
export class ListMediaAssetsHandler implements IQueryHandler<
  ListMediaAssetsQuery,
  ListMediaAssetsResult
> {
  constructor(
    @Inject(MEDIA_ASSET_REPOSITORY)
    private readonly mediaAssets: MediaAssetRepository,
  ) {}

  async execute(query: ListMediaAssetsQuery): Promise<ListMediaAssetsResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'createdAt');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'desc');

    const { items, total } = await this.mediaAssets.list({
      page,
      limit,
      search: query.input.search,
      mediaKind: query.input.mediaKind,
      purpose: query.input.purpose,
      sortBy,
      sortOrder,
    });

    return createPaginatedResult(items.map(toMediaAssetDto), page, limit, total);
  }
}
