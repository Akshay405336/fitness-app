import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject, Injectable } from '@nestjs/common';

import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import {
  type ExerciseAlternativeRef,
  type ExerciseCategoryRef,
  type ExerciseEquipmentRef,
  type ExerciseMuscleGroupRef,
} from '@/modules/workout/domain/entities/exercise.entity';
import { type MediaAssetEntity } from '@/modules/workout/domain/entities/media-asset.entity';
import {
  MasterDataStatus,
  MediaAssetKind,
  type MuscleGroupRole,
} from '@/modules/workout/domain/enums/workout.enums';
import {
  EQUIPMENT_REPOSITORY,
  type EquipmentRepository,
} from '@/modules/workout/domain/repositories/equipment.repository';
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';
import {
  MEDIA_ASSET_REPOSITORY,
  type MediaAssetRepository,
} from '@/modules/workout/domain/repositories/media-asset.repository';
import {
  MUSCLE_GROUP_REPOSITORY,
  type MuscleGroupRepository,
} from '@/modules/workout/domain/repositories/muscle-group.repository';
import {
  WORKOUT_CATEGORY_REPOSITORY,
  type WorkoutCategoryRepository,
} from '@/modules/workout/domain/repositories/workout-category.repository';

@Injectable()
export class ExerciseRelationResolver {
  constructor(
    @Inject(WORKOUT_CATEGORY_REPOSITORY)
    private readonly categories: WorkoutCategoryRepository,
    @Inject(MUSCLE_GROUP_REPOSITORY)
    private readonly muscleGroups: MuscleGroupRepository,
    @Inject(EQUIPMENT_REPOSITORY)
    private readonly equipmentRepo: EquipmentRepository,
    @Inject(MEDIA_ASSET_REPOSITORY)
    private readonly mediaAssets: MediaAssetRepository,
    @Inject(EXERCISE_REPOSITORY)
    private readonly exercises: ExerciseRepository,
  ) {}

  async resolveCategories(
    categoryIds: string[],
    tx?: DomainTransactionContext,
  ): Promise<ExerciseCategoryRef[]> {
    const found = await this.categories.findManyByIds(categoryIds, tx);
    const byId = new Map(found.map((item) => [item.id, item]));
    return categoryIds.map((id) => {
      const entity = byId.get(id);
      if (!entity) {
        throw new DomainValidationException(`Workout category "${id}" does not exist.`, [
          { field: 'categoryIds', message: 'Invalid workout category ID.' },
        ]);
      }
      if (entity.props.status === MasterDataStatus.ARCHIVED) {
        throw new DomainValidationException(
          `Workout category "${entity.props.name}" is archived and cannot be assigned.`,
          [{ field: 'categoryIds', message: 'Archived category cannot be assigned.' }],
        );
      }
      return { id: entity.id, name: entity.props.name, slug: entity.props.slug };
    });
  }

  async resolveMuscleGroups(
    assignments: Array<{ muscleGroupId: string; role: MuscleGroupRole }>,
    tx?: DomainTransactionContext,
  ): Promise<ExerciseMuscleGroupRef[]> {
    const ids = assignments.map((a) => a.muscleGroupId);
    const found = await this.muscleGroups.findManyByIds(ids, tx);
    const byId = new Map(found.map((item) => [item.id, item]));
    return assignments.map((assignment) => {
      const entity = byId.get(assignment.muscleGroupId);
      if (!entity) {
        throw new DomainValidationException(
          `Muscle group "${assignment.muscleGroupId}" does not exist.`,
          [{ field: 'muscleGroups', message: 'Invalid muscle group ID.' }],
        );
      }
      if (entity.props.status === MasterDataStatus.ARCHIVED) {
        throw new DomainValidationException(
          `Muscle group "${entity.props.name}" is archived and cannot be assigned.`,
          [{ field: 'muscleGroups', message: 'Archived muscle group cannot be assigned.' }],
        );
      }
      return {
        id: entity.id,
        name: entity.props.name,
        slug: entity.props.slug,
        bodyRegion: entity.props.bodyRegion,
        role: assignment.role,
      };
    });
  }

  async resolveEquipment(
    equipmentIds: string[],
    tx?: DomainTransactionContext,
  ): Promise<ExerciseEquipmentRef[]> {
    if (equipmentIds.length === 0) return [];
    const found = await this.equipmentRepo.findManyByIds(equipmentIds, tx);
    const byId = new Map(found.map((item) => [item.id, item]));
    return equipmentIds.map((id) => {
      const entity = byId.get(id);
      if (!entity) {
        throw new DomainValidationException(`Equipment item "${id}" does not exist.`, [
          { field: 'equipmentIds', message: 'Invalid equipment ID.' },
        ]);
      }
      if (entity.props.status === MasterDataStatus.ARCHIVED) {
        throw new DomainValidationException(
          `Equipment "${entity.props.name}" is archived and cannot be assigned.`,
          [{ field: 'equipmentIds', message: 'Archived equipment cannot be assigned.' }],
        );
      }
      return { id: entity.id, name: entity.props.name, slug: entity.props.slug };
    });
  }

  async resolveMediaPair(
    thumbnailMediaId: string | null | undefined,
    videoMediaId: string | null | undefined,
    tx?: DomainTransactionContext,
  ): Promise<{
    thumbnailMedia: MediaAssetEntity | null;
    videoMedia: MediaAssetEntity | null;
  }> {
    const ids = [thumbnailMediaId, videoMediaId].filter((v): v is string => Boolean(v));
    const assets = await this.mediaAssets.findManyByIds(ids, tx);
    const byId = new Map(assets.map((item) => [item.id, item]));

    let thumbnailMedia: MediaAssetEntity | null = null;
    if (thumbnailMediaId) {
      const found = byId.get(thumbnailMediaId);
      if (!found) {
        throw new DomainValidationException('Thumbnail media asset not found.', [
          { field: 'thumbnailMediaId', message: 'Thumbnail media does not exist.' },
        ]);
      }
      if (found.props.mediaKind !== MediaAssetKind.IMAGE) {
        throw new DomainValidationException('Thumbnail media must be an image.', [
          {
            field: 'thumbnailMediaId',
            message: 'Thumbnail must be an IMAGE asset.',
            code: WORKOUT_ERROR_CODES.MEDIA_UNSUPPORTED_TYPE,
          },
        ]);
      }
      thumbnailMedia = found;
    }

    let videoMedia: MediaAssetEntity | null = null;
    if (videoMediaId) {
      const found = byId.get(videoMediaId);
      if (!found) {
        throw new DomainValidationException('Video media asset not found.', [
          { field: 'videoMediaId', message: 'Video media does not exist.' },
        ]);
      }
      if (found.props.mediaKind !== MediaAssetKind.VIDEO) {
        throw new DomainValidationException('Exercise video must be a video asset.', [
          {
            field: 'videoMediaId',
            message: 'Video must be a VIDEO asset.',
            code: WORKOUT_ERROR_CODES.MEDIA_UNSUPPORTED_TYPE,
          },
        ]);
      }
      videoMedia = found;
    }

    return { thumbnailMedia, videoMedia };
  }

  async resolveAlternatives(
    exerciseId: string,
    alternatives: Array<{
      alternativeExerciseId: string;
      displayOrder: number;
      note?: string | null;
    }>,
    tx?: DomainTransactionContext,
  ): Promise<ExerciseAlternativeRef[]> {
    if (alternatives.length === 0) return [];
    const targetIds = alternatives.map((a) => a.alternativeExerciseId);
    if (targetIds.includes(exerciseId)) {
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
    const found = await this.exercises.findManyByIds(targetIds, tx);
    const byId = new Map(found.map((item) => [item.id, item]));

    return alternatives.map((item) => {
      const target = byId.get(item.alternativeExerciseId);
      if (!target) {
        throw new DomainValidationException(
          `Alternative exercise "${item.alternativeExerciseId}" does not exist.`,
          [
            {
              field: 'alternatives',
              message: 'Invalid alternative exercise ID.',
              code: WORKOUT_ERROR_CODES.INVALID_EXERCISE_ALTERNATIVE,
            },
          ],
        );
      }
      return {
        id: target.id,
        exerciseCode: target.props.exerciseCode,
        name: target.props.name,
        slug: target.props.slug,
        difficulty: target.props.difficulty,
        trackingMode: target.props.trackingMode,
        status: target.props.status,
        displayOrder: item.displayOrder,
        note: item.note ?? null,
      };
    });
  }
}
