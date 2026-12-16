import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ForbiddenOperationException } from '@/common/application/exceptions/forbidden-operation.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import {
  MEDIA_ASSET_REPOSITORY,
  type MediaAssetRepository,
} from '@/modules/workout/domain/repositories/media-asset.repository';

import { GetCatalogMediaQuery } from './get-catalog-media.query';
import { type GetCatalogMediaResult } from './get-catalog-media.result';

@QueryHandler(GetCatalogMediaQuery)
export class GetCatalogMediaHandler implements IQueryHandler<
  GetCatalogMediaQuery,
  GetCatalogMediaResult
> {
  constructor(
    @Inject(MEDIA_ASSET_REPOSITORY)
    private readonly mediaAssets: MediaAssetRepository,
  ) {}

  async execute(query: GetCatalogMediaQuery): Promise<GetCatalogMediaResult> {
    const entity = await this.mediaAssets.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Media asset not found.');
    }

    const visibility = await this.mediaAssets.isPublishedPublicCatalogAsset(entity.id);
    if (visibility === 'NOT_PUBLIC') {
      throw new ResourceNotFoundException('Published catalog media asset not found.');
    }
    if (visibility === 'PREMIUM_LOCKED' && !query.hasPremiumEntitlement) {
      throw new ForbiddenOperationException(
        'Premium entitlement is required to stream this workout media.',
      );
    }

    return entity;
  }
}
