import { WORKOUT_ERROR_CODES } from '@fitness/contracts';

import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

import {
  ContentPublishStatus,
  type ExerciseTrackingMode,
  MuscleGroupRole,
  type WorkoutDifficulty,
  type WorkoutLocation,
} from '../enums/workout.enums';
import { validateNumericBounds } from '../value-objects/exercise-prescription.vo';
import { type MediaAssetEntity } from './media-asset.entity';

export interface ExerciseInstructionStep {
  stepNumber: number;
  title?: string | null;
  description: string;
  tip?: string | null;
}

export interface ExerciseCategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface ExerciseMuscleGroupRef {
  id: string;
  name: string;
  slug: string;
  bodyRegion: string;
  role: MuscleGroupRole;
}

export interface ExerciseEquipmentRef {
  id: string;
  name: string;
  slug: string;
}

export interface ExerciseAlternativeRef {
  id: string;
  exerciseCode: string;
  name: string;
  slug: string;
  difficulty: WorkoutDifficulty;
  trackingMode: ExerciseTrackingMode;
  status: ContentPublishStatus;
  displayOrder: number;
  note: string | null;
}

export interface ExerciseProps {
  id: string;
  exerciseCode: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  categoryLabel: string | null;
  targetMusclesLabel: string | null;
  equipmentLabel: string | null;
  focusAreas: string | null;
  difficulty: WorkoutDifficulty;
  locations: WorkoutLocation[];
  trackingMode: ExerciseTrackingMode;
  howToPerform: string | null;
  commonMistakes: string | null;
  instructions: ExerciseInstructionStep[];
  safetyNotes: string | null;
  thumbnailMediaId: string | null;
  thumbnailMedia: MediaAssetEntity | null;
  videoMediaId: string | null;
  videoMedia: MediaAssetEntity | null;
  defaultSets: number | null;
  defaultRepsMin: number | null;
  defaultRepsMax: number | null;
  defaultWeightKg: number | null;
  defaultDurationSeconds: number | null;
  defaultDistanceMeters: number | null;
  defaultRestSeconds: number | null;
  defaultTempo: string | null;
  status: ContentPublishStatus;
  version: number;
  publishedVersion: number | null;
  publishedSnapshot: Record<string, unknown> | null;
  publishedAt: Date | null;
  archivedAt: Date | null;
  categories: ExerciseCategoryRef[];
  muscleGroups: ExerciseMuscleGroupRef[];
  equipment: ExerciseEquipmentRef[];
  alternatives: ExerciseAlternativeRef[];
  packageUsageCount: number;
  workoutDayUsageCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export class ExerciseEntity {
  private constructor(public readonly props: ExerciseProps) {}

  static create(
    input: Omit<
      ExerciseProps,
      | 'status'
      | 'version'
      | 'publishedVersion'
      | 'publishedSnapshot'
      | 'publishedAt'
      | 'archivedAt'
      | 'packageUsageCount'
      | 'workoutDayUsageCount'
      | 'categoryLabel'
      | 'targetMusclesLabel'
      | 'equipmentLabel'
      | 'focusAreas'
      | 'howToPerform'
      | 'commonMistakes'
    > & {
      categoryLabel?: string | null;
      targetMusclesLabel?: string | null;
      equipmentLabel?: string | null;
      focusAreas?: string | null;
      howToPerform?: string | null;
      commonMistakes?: string | null;
    },
  ): ExerciseEntity {
    ExerciseEntity.assertInvariants({
      id: input.id,
      locations: input.locations,
      categories: input.categories,
      muscleGroups: input.muscleGroups,
      alternatives: input.alternatives,
      instructions: input.instructions,
      defaultSets: input.defaultSets,
      defaultRepsMin: input.defaultRepsMin,
      defaultRepsMax: input.defaultRepsMax,
      defaultWeightKg: input.defaultWeightKg,
      defaultDurationSeconds: input.defaultDurationSeconds,
      defaultDistanceMeters: input.defaultDistanceMeters,
      defaultRestSeconds: input.defaultRestSeconds,
      defaultTempo: input.defaultTempo,
    });

    return new ExerciseEntity({
      ...input,
      categoryLabel: input.categoryLabel ?? null,
      targetMusclesLabel: input.targetMusclesLabel ?? null,
      equipmentLabel: input.equipmentLabel ?? null,
      focusAreas: input.focusAreas ?? null,
      howToPerform: input.howToPerform ?? null,
      commonMistakes: input.commonMistakes ?? null,
      status: ContentPublishStatus.DRAFT,
      version: 1,
      publishedVersion: null,
      publishedSnapshot: null,
      publishedAt: null,
      archivedAt: null,
      packageUsageCount: 0,
      workoutDayUsageCount: 0,
    });
  }

  static rehydrate(props: ExerciseProps): ExerciseEntity {
    return new ExerciseEntity(props);
  }

  get id(): string {
    return this.props.id;
  }

  get isBodyweight(): boolean {
    return this.props.equipment.length === 0;
  }

  get isReferencedInPackages(): boolean {
    return this.props.packageUsageCount > 0;
  }

  get isReferencedInWorkoutDays(): boolean {
    return (this.props.workoutDayUsageCount ?? 0) > 0;
  }

  private static assertInvariants(data: {
    id: string;
    locations: WorkoutLocation[];
    categories: Array<{ id: string }>;
    muscleGroups: Array<{ id: string; role: MuscleGroupRole }>;
    alternatives: Array<{ id: string }>;
    instructions: ExerciseInstructionStep[];
    defaultSets: number | null;
    defaultRepsMin: number | null;
    defaultRepsMax: number | null;
    defaultWeightKg: number | null;
    defaultDurationSeconds: number | null;
    defaultDistanceMeters: number | null;
    defaultRestSeconds: number | null;
    defaultTempo: string | null;
  }): void {
    const muscleIds = data.muscleGroups.map((m) => m.id);
    if (new Set(muscleIds).size !== muscleIds.length) {
      throw new DomainValidationException(
        'A muscle group cannot be assigned as both primary and secondary on the same exercise.',
        [{ field: 'muscleGroups', message: 'Duplicate muscle groups are not allowed.' }],
      );
    }
    for (const alt of data.alternatives) {
      if (alt.id === data.id) {
        throw new DomainValidationException(
          'An exercise cannot reference itself as an alternative.',
          [
            {
              field: 'alternatives',
              message: 'Self-reference is not allowed.',
              code: WORKOUT_ERROR_CODES.INVALID_EXERCISE_ALTERNATIVE,
            },
          ],
        );
      }
    }
    const altIds = data.alternatives.map((a) => a.id);
    if (new Set(altIds).size !== altIds.length) {
      throw new DomainValidationException('Duplicate alternative exercises are not allowed.', [
        {
          field: 'alternatives',
          message: 'Duplicate alternatives are not allowed.',
          code: WORKOUT_ERROR_CODES.INVALID_EXERCISE_ALTERNATIVE,
        },
      ]);
    }

    validateNumericBounds({
      sets: data.defaultSets,
      repsMin: data.defaultRepsMin,
      repsMax: data.defaultRepsMax,
      targetWeightKg: data.defaultWeightKg,
      durationSeconds: data.defaultDurationSeconds,
      distanceMeters: data.defaultDistanceMeters,
      restSeconds: data.defaultRestSeconds,
      tempo: data.defaultTempo,
    });
  }

  update(
    patch: Partial<
      Omit<
        ExerciseProps,
        | 'id'
        | 'status'
        | 'version'
        | 'publishedVersion'
        | 'publishedSnapshot'
        | 'publishedAt'
        | 'archivedAt'
        | 'packageUsageCount'
        | 'workoutDayUsageCount'
        | 'createdAt'
      >
    > & { updatedAt: Date },
  ): ExerciseEntity {
    const merged: ExerciseProps = {
      ...this.props,
      ...patch,
      version: this.props.version + 1,
    };

    ExerciseEntity.assertInvariants({
      id: merged.id,
      locations: merged.locations,
      categories: merged.categories,
      muscleGroups: merged.muscleGroups,
      alternatives: merged.alternatives,
      instructions: merged.instructions,
      defaultSets: merged.defaultSets,
      defaultRepsMin: merged.defaultRepsMin,
      defaultRepsMax: merged.defaultRepsMax,
      defaultWeightKg: merged.defaultWeightKg,
      defaultDurationSeconds: merged.defaultDurationSeconds,
      defaultDistanceMeters: merged.defaultDistanceMeters,
      defaultRestSeconds: merged.defaultRestSeconds,
      defaultTempo: merged.defaultTempo,
    });

    return new ExerciseEntity(merged);
  }

  publish(now: Date): ExerciseEntity {
    const nextVersion = this.props.version + 1;
    const snapshot: Record<string, unknown> = {
      id: this.props.id,
      exerciseCode: this.props.exerciseCode,
      name: this.props.name,
      slug: this.props.slug,
      difficulty: this.props.difficulty,
      locations: this.props.locations,
      trackingMode: this.props.trackingMode,
      focusAreas: this.props.focusAreas,
      howToPerform: this.props.howToPerform,
      commonMistakes: this.props.commonMistakes,
      instructions: this.props.instructions,
      safetyNotes: this.props.safetyNotes,
      thumbnailMediaId: this.props.thumbnailMediaId,
      videoMediaId: this.props.videoMediaId,
      publishedVersion: nextVersion,
    };

    return new ExerciseEntity({
      ...this.props,
      status: ContentPublishStatus.PUBLISHED,
      version: nextVersion,
      publishedVersion: nextVersion,
      publishedSnapshot: snapshot,
      publishedAt: now,
      archivedAt: null,
      updatedAt: now,
    });
  }

  unpublish(now: Date): ExerciseEntity {
    return new ExerciseEntity({
      ...this.props,
      status: ContentPublishStatus.DRAFT,
      version: this.props.version + 1,
      updatedAt: now,
    });
  }

  archive(now: Date): ExerciseEntity {
    return new ExerciseEntity({
      ...this.props,
      status: ContentPublishStatus.ARCHIVED,
      archivedAt: now,
      version: this.props.version + 1,
      updatedAt: now,
    });
  }

  restore(now: Date): ExerciseEntity {
    return new ExerciseEntity({
      ...this.props,
      status: ContentPublishStatus.DRAFT,
      archivedAt: null,
      version: this.props.version + 1,
      updatedAt: now,
    });
  }
}
