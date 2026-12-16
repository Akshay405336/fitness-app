import { type SortDirection } from '@fitness/contracts';

import {
  type PackageAccessType,
  type WorkoutDifficulty,
  type WorkoutGoal,
  type WorkoutLocation,
} from '@/modules/workout/domain/enums/workout.enums';

export class ListCatalogPackagesQuery {
  constructor(
    public readonly input: {
      page?: number;
      limit?: number;
      search?: string;
      goal?: WorkoutGoal;
      difficulty?: WorkoutDifficulty;
      accessType?: PackageAccessType;
      location?: WorkoutLocation;
      categoryId?: string;
      isFeatured?: boolean;
      sortBy?: 'title' | 'durationDays' | 'publishedAt';
      sortOrder?: SortDirection;
      hasPremiumEntitlement?: boolean;
    },
  ) {}
}
