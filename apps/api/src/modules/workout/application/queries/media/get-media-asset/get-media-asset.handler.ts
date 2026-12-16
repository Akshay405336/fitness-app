import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import {
  MEDIA_ASSET_REPOSITORY,
  type MediaAssetRepository,
} from '@/modules/workout/domain/repositories/media-asset.repository';

import { GetMediaAssetQuery } from './get-media-asset.query';
import { type GetMediaAssetResult } from './get-media-asset.result';

@QueryHandler(GetMediaAssetQuery)
export class GetMediaAssetHandler implements IQueryHandler<
  GetMediaAssetQuery,
  GetMediaAssetResult
> {
  constructor(
    @Inject(MEDIA_ASSET_REPOSITORY)
    private readonly mediaAssets: MediaAssetRepository,
  ) {}

  async execute(query: GetMediaAssetQuery): Promise<GetMediaAssetResult> {
    const entity = await this.mediaAssets.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Media asset not found.');
    }
    return entity;
  }
}
