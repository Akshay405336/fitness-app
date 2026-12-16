import { type SortDirection } from '@fitness/contracts';

import {
  type ContentPublishStatus,
  type ExerciseTrackingMode,
  type WorkoutDifficulty,
  type WorkoutLocation,
} from '@/modules/workout/domain/enums/workout.enums';

export class ListExercisesQuery {
  constructor(
    public readonly input: {
      page?: number;
      limit?: number;
      search?: string;
      status?: ContentPublishStatus;
      difficulty?: WorkoutDifficulty;
      trackingMode?: ExerciseTrackingMode;
      location?: WorkoutLocation;
      categoryId?: string;
      muscleGroupId?: string;
      equipmentId?: string;
      bodyweightOnly?: boolean;
      sortBy?: 'name' | 'exerciseCode' | 'difficulty' | 'createdAt' | 'updatedAt';
      sortOrder?: SortDirection;
    },
  ) {}
}
