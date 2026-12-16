import { type MediaAssetDto, type PaginationMeta } from '@fitness/contracts';

export interface ListMediaAssetsResult {
  items: MediaAssetDto[];
  meta: PaginationMeta;
}
