import { type SortDirection } from '@fitness/contracts';

import {
  type MediaAssetKind,
  type MediaAssetPurpose,
} from '@/modules/workout/domain/enums/workout.enums';

export class ListMediaAssetsQuery {
  constructor(
    public readonly input: {
      page?: number;
      limit?: number;
      search?: string;
      mediaKind?: MediaAssetKind;
      purpose?: MediaAssetPurpose;
      sortBy?: 'createdAt' | 'originalFileName' | 'fileSizeBytes';
      sortOrder?: SortDirection;
    },
  ) {}
}
