import { type ExerciseInstructionStep } from '@/modules/workout/domain/entities/exercise.entity';
import {
  type ExerciseTrackingMode,
  type MuscleGroupRole,
  type WorkoutDifficulty,
  type WorkoutLocation,
} from '@/modules/workout/domain/enums/workout.enums';

import { type AuditActorContext } from '../../../services/master-data-helpers';

export class CreateExerciseCommand {
  constructor(
    public readonly input: {
      exerciseCode?: string;
      name: string;
      slug?: string;
      shortDescription?: string | null;
      description?: string | null;
      categoryLabel?: string | null;
      targetMusclesLabel?: string | null;
      equipmentLabel?: string | null;
      focusAreas?: string | null;
      difficulty: WorkoutDifficulty;
      locations: WorkoutLocation[];
      trackingMode: ExerciseTrackingMode;
      howToPerform?: string | null;
      commonMistakes?: string | null;
      instructions: ExerciseInstructionStep[];
      safetyNotes?: string | null;
      thumbnailMediaId?: string | null;
      videoMediaId?: string | null;
      publishImmediately?: boolean;
      defaultSets?: number | null;
      defaultRepsMin?: number | null;
      defaultRepsMax?: number | null;
      defaultWeightKg?: number | null;
      defaultDurationSeconds?: number | null;
      defaultDistanceMeters?: number | null;
      defaultRestSeconds?: number | null;
      defaultTempo?: string | null;
      categoryIds: string[];
      muscleGroups: Array<{ muscleGroupId: string; role: MuscleGroupRole }>;
      equipmentIds: string[];
      alternatives: Array<{
        alternativeExerciseId: string;
        displayOrder: number;
        note?: string | null;
      }>;
      actor: AuditActorContext;
    },
  ) {}
}
