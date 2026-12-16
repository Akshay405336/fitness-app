import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import { ExerciseRelationResolver } from '@/modules/workout/application/services/exercise-relation-resolver';
import { toExerciseDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import { ExerciseEntity } from '@/modules/workout/domain/entities/exercise.entity';
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';
import { CodeVo } from '@/modules/workout/domain/value-objects/code.vo';
import { SlugVo } from '@/modules/workout/domain/value-objects/slug.vo';

import { CreateExerciseCommand } from './create-exercise.command';
import { type CreateExerciseResult } from './create-exercise.result';

@CommandHandler(CreateExerciseCommand)
export class CreateExerciseHandler implements ICommandHandler<
  CreateExerciseCommand,
  CreateExerciseResult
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
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: CreateExerciseCommand): Promise<CreateExerciseResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const exerciseId = this.idGenerator.generateUuid();
      const trimmedName = input.name.trim();
      let slug = input.slug
        ? SlugVo.fromRaw(input.slug, 'slug').value
        : SlugVo.generateFromText(trimmedName, 'exercise').value;
      let exerciseCode = input.exerciseCode
        ? CodeVo.fromRaw(input.exerciseCode, 'exerciseCode').value
        : CodeVo.generate('EX', trimmedName).value;

      const nameTaken = await this.exercises.existsByNameCaseInsensitive(
        trimmedName,
        undefined,
        tx,
      );
      if (nameTaken) {
        throw new ConflictApplicationException(
          `Exercise "${trimmedName}" already exists.`,
          WORKOUT_ERROR_CODES.EXERCISE_NAME_CONFLICT,
        );
      }

      if (await this.exercises.existsBySlug(slug, undefined, tx)) {
        if (input.slug) {
          throw new ConflictApplicationException(
            `Exercise slug "${slug}" already exists.`,
            WORKOUT_ERROR_CODES.EXERCISE_SLUG_CONFLICT,
          );
        }
        let suffix = 2;
        while (await this.exercises.existsBySlug(`${slug}-${suffix}`, undefined, tx)) {
          suffix += 1;
        }
        slug = `${slug}-${suffix}`.slice(0, 180);
      }

      if (await this.exercises.existsByCodeCaseInsensitive(exerciseCode, undefined, tx)) {
        if (input.exerciseCode) {
          throw new ConflictApplicationException(
            `Exercise code "${exerciseCode}" already exists.`,
            WORKOUT_ERROR_CODES.EXERCISE_CODE_CONFLICT,
          );
        }
        exerciseCode = CodeVo.generate('EX', `${trimmedName}-${Date.now().toString(36)}`).value;
      }

      const [categories, muscleGroups, equipment, mediaPair, alternatives] = await Promise.all([
        this.relationResolver.resolveCategories(input.categoryIds, tx),
        this.relationResolver.resolveMuscleGroups(input.muscleGroups, tx),
        this.relationResolver.resolveEquipment(input.equipmentIds, tx),
        this.relationResolver.resolveMediaPair(input.thumbnailMediaId, input.videoMediaId, tx),
        this.relationResolver.resolveAlternatives(exerciseId, input.alternatives, tx),
      ]);

      const normalizedInstructions = input.instructions
        .slice()
        .sort((a, b) => a.stepNumber - b.stepNumber)
        .map((step, idx) => ({
          stepNumber: idx + 1,
          title: step.title ?? null,
          description: step.description.trim(),
          tip: step.tip ?? null,
        }));

      const draftEntity = ExerciseEntity.create({
        id: exerciseId,
        exerciseCode,
        name: trimmedName,
        slug,
        shortDescription: input.shortDescription ?? null,
        description: input.description ?? null,
        categoryLabel: input.categoryLabel ?? null,
        targetMusclesLabel: input.targetMusclesLabel ?? null,
        equipmentLabel: input.equipmentLabel ?? null,
        focusAreas: input.focusAreas ?? null,
        difficulty: input.difficulty,
        locations: input.locations,
        trackingMode: input.trackingMode,
        howToPerform: input.howToPerform ?? null,
        commonMistakes: input.commonMistakes ?? null,
        instructions: normalizedInstructions,
        safetyNotes: input.safetyNotes ?? null,
        thumbnailMediaId: mediaPair.thumbnailMedia?.id ?? null,
        thumbnailMedia: mediaPair.thumbnailMedia,
        videoMediaId: mediaPair.videoMedia?.id ?? null,
        videoMedia: mediaPair.videoMedia,
        defaultSets: input.defaultSets ?? null,
        defaultRepsMin: input.defaultRepsMin ?? null,
        defaultRepsMax: input.defaultRepsMax ?? null,
        defaultWeightKg: input.defaultWeightKg ?? null,
        defaultDurationSeconds: input.defaultDurationSeconds ?? null,
        defaultDistanceMeters: input.defaultDistanceMeters ?? null,
        defaultRestSeconds: input.defaultRestSeconds ?? null,
        defaultTempo: input.defaultTempo ?? null,
        categories,
        muscleGroups,
        equipment,
        alternatives,
        createdAt: now,
        updatedAt: now,
      });

      const entity = input.publishImmediately ? draftEntity.publish(now) : draftEntity;

      const persisted = await this.exercises.save(entity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EXERCISE',
          entityId: persisted.id,
          action: 'EXERCISE_CREATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: {
            exerciseCode: persisted.props.exerciseCode,
            name: persisted.props.name,
            trackingMode: persisted.props.trackingMode,
          },
        },
        tx,
      );

      return persisted;
    });

    return toExerciseDetailDto(saved);
  }
}
