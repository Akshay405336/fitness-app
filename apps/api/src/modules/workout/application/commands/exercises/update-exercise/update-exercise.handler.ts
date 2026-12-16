import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import { ExerciseRelationResolver } from '@/modules/workout/application/services/exercise-relation-resolver';
import { toExerciseDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';
import { CodeVo } from '@/modules/workout/domain/value-objects/code.vo';
import { SlugVo } from '@/modules/workout/domain/value-objects/slug.vo';

import { UpdateExerciseCommand } from './update-exercise.command';
import { type UpdateExerciseResult } from './update-exercise.result';

@CommandHandler(UpdateExerciseCommand)
export class UpdateExerciseHandler implements ICommandHandler<
  UpdateExerciseCommand,
  UpdateExerciseResult
> {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exercises: ExerciseRepository,
    private readonly relationResolver: ExerciseRelationResolver,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async execute(command: UpdateExerciseCommand): Promise<UpdateExerciseResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.exercises.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Exercise not found.');
      }

      const trimmedName = input.name !== undefined ? input.name.trim() : existing.props.name;
      const slug =
        input.slug !== undefined ? SlugVo.fromRaw(input.slug, 'slug').value : existing.props.slug;
      const exerciseCode =
        input.exerciseCode !== undefined
          ? CodeVo.fromRaw(input.exerciseCode, 'exerciseCode').value
          : existing.props.exerciseCode;

      if (input.name !== undefined) {
        const nameTaken = await this.exercises.existsByNameCaseInsensitive(
          trimmedName,
          existing.id,
          tx,
        );
        if (nameTaken) {
          throw new ConflictApplicationException(
            `Exercise "${trimmedName}" already exists.`,
            WORKOUT_ERROR_CODES.EXERCISE_NAME_CONFLICT,
          );
        }
      }

      if (input.slug !== undefined) {
        const slugTaken = await this.exercises.existsBySlug(slug, existing.id, tx);
        if (slugTaken) {
          throw new ConflictApplicationException(
            `Exercise slug "${slug}" already exists.`,
            WORKOUT_ERROR_CODES.EXERCISE_SLUG_CONFLICT,
          );
        }
      }

      if (input.exerciseCode !== undefined) {
        const codeTaken = await this.exercises.existsByCodeCaseInsensitive(
          exerciseCode,
          existing.id,
          tx,
        );
        if (codeTaken) {
          throw new ConflictApplicationException(
            `Exercise code "${exerciseCode}" already exists.`,
            WORKOUT_ERROR_CODES.EXERCISE_CODE_CONFLICT,
          );
        }
      }

      const nextThumbId =
        input.thumbnailMediaId !== undefined
          ? input.thumbnailMediaId
          : existing.props.thumbnailMediaId;
      const nextVideoId =
        input.videoMediaId !== undefined ? input.videoMediaId : existing.props.videoMediaId;

      const [categories, muscleGroups, equipment, mediaPair, alternatives] = await Promise.all([
        input.categoryIds !== undefined
          ? this.relationResolver.resolveCategories(input.categoryIds, tx)
          : Promise.resolve(existing.props.categories),
        input.muscleGroups !== undefined
          ? this.relationResolver.resolveMuscleGroups(input.muscleGroups, tx)
          : Promise.resolve(existing.props.muscleGroups),
        input.equipmentIds !== undefined
          ? this.relationResolver.resolveEquipment(input.equipmentIds, tx)
          : Promise.resolve(existing.props.equipment),
        this.relationResolver.resolveMediaPair(nextThumbId, nextVideoId, tx),
        input.alternatives !== undefined
          ? this.relationResolver.resolveAlternatives(existing.id, input.alternatives, tx)
          : Promise.resolve(existing.props.alternatives),
      ]);

      const normalizedInstructions =
        input.instructions !== undefined
          ? input.instructions
              .slice()
              .sort((a, b) => a.stepNumber - b.stepNumber)
              .map((step, idx) => ({
                stepNumber: idx + 1,
                title: step.title ?? null,
                description: step.description.trim(),
                tip: step.tip ?? null,
              }))
          : existing.props.instructions;

      const updated = existing.update({
        exerciseCode,
        name: trimmedName,
        slug,
        shortDescription:
          input.shortDescription !== undefined
            ? input.shortDescription
            : existing.props.shortDescription,
        description:
          input.description !== undefined ? input.description : existing.props.description,
        categoryLabel:
          input.categoryLabel !== undefined ? input.categoryLabel : existing.props.categoryLabel,
        targetMusclesLabel:
          input.targetMusclesLabel !== undefined
            ? input.targetMusclesLabel
            : existing.props.targetMusclesLabel,
        equipmentLabel:
          input.equipmentLabel !== undefined ? input.equipmentLabel : existing.props.equipmentLabel,
        focusAreas: input.focusAreas !== undefined ? input.focusAreas : existing.props.focusAreas,
        difficulty: input.difficulty ?? existing.props.difficulty,
        locations: input.locations ?? existing.props.locations,
        trackingMode: input.trackingMode ?? existing.props.trackingMode,
        howToPerform:
          input.howToPerform !== undefined ? input.howToPerform : existing.props.howToPerform,
        commonMistakes:
          input.commonMistakes !== undefined ? input.commonMistakes : existing.props.commonMistakes,
        instructions: normalizedInstructions,
        safetyNotes:
          input.safetyNotes !== undefined ? input.safetyNotes : existing.props.safetyNotes,
        thumbnailMediaId: mediaPair.thumbnailMedia?.id ?? null,
        thumbnailMedia: mediaPair.thumbnailMedia,
        videoMediaId: mediaPair.videoMedia?.id ?? null,
        videoMedia: mediaPair.videoMedia,
        defaultSets:
          input.defaultSets !== undefined ? input.defaultSets : existing.props.defaultSets,
        defaultRepsMin:
          input.defaultRepsMin !== undefined ? input.defaultRepsMin : existing.props.defaultRepsMin,
        defaultRepsMax:
          input.defaultRepsMax !== undefined ? input.defaultRepsMax : existing.props.defaultRepsMax,
        defaultWeightKg:
          input.defaultWeightKg !== undefined
            ? input.defaultWeightKg
            : existing.props.defaultWeightKg,
        defaultDurationSeconds:
          input.defaultDurationSeconds !== undefined
            ? input.defaultDurationSeconds
            : existing.props.defaultDurationSeconds,
        defaultDistanceMeters:
          input.defaultDistanceMeters !== undefined
            ? input.defaultDistanceMeters
            : existing.props.defaultDistanceMeters,
        defaultRestSeconds:
          input.defaultRestSeconds !== undefined
            ? input.defaultRestSeconds
            : existing.props.defaultRestSeconds,
        defaultTempo:
          input.defaultTempo !== undefined ? input.defaultTempo : existing.props.defaultTempo,
        categories,
        muscleGroups,
        equipment,
        alternatives,
        updatedAt: now,
      });

      const persisted = await this.exercises.save(updated, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EXERCISE',
          entityId: persisted.id,
          action: 'EXERCISE_UPDATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: {
            exerciseCode: persisted.props.exerciseCode,
            name: persisted.props.name,
            version: persisted.props.version,
          },
        },
        tx,
      );

      return persisted;
    });

    return toExerciseDetailDto(saved);
  }
}
