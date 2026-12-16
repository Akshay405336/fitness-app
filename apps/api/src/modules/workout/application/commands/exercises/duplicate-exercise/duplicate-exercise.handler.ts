import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import { toExerciseDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import { ExerciseEntity } from '@/modules/workout/domain/entities/exercise.entity';
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';
import { CodeVo } from '@/modules/workout/domain/value-objects/code.vo';
import { SlugVo } from '@/modules/workout/domain/value-objects/slug.vo';

import { DuplicateExerciseCommand } from './duplicate-exercise.command';
import { type DuplicateExerciseResult } from './duplicate-exercise.result';

@CommandHandler(DuplicateExerciseCommand)
export class DuplicateExerciseHandler implements ICommandHandler<
  DuplicateExerciseCommand,
  DuplicateExerciseResult
> {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exercises: ExerciseRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: DuplicateExerciseCommand): Promise<DuplicateExerciseResult> {
    const now = this.clock.now();
    const { input } = command;

    const duplicated = await this.transaction.runInTransaction(async (tx) => {
      const source = await this.exercises.findById(input.id, tx);
      if (!source) {
        throw new ResourceNotFoundException('Source exercise not found.');
      }

      let candidateName = `${source.props.name} (Copy)`;
      let counter = 2;
      while (await this.exercises.existsByNameCaseInsensitive(candidateName, undefined, tx)) {
        candidateName = `${source.props.name} (Copy ${counter++})`;
      }

      let candidateSlug = SlugVo.generateFromText(candidateName, 'exercise').value;
      if (await this.exercises.existsBySlug(candidateSlug, undefined, tx)) {
        candidateSlug = `${candidateSlug}-${Date.now().toString(36)}`.slice(0, 180);
      }

      const candidateCode = CodeVo.generate('EX', candidateName).value;
      const copyId = this.idGenerator.generateUuid();

      const entity = ExerciseEntity.create({
        id: copyId,
        exerciseCode: candidateCode,
        name: candidateName,
        slug: candidateSlug,
        shortDescription: source.props.shortDescription,
        description: source.props.description,
        categoryLabel: source.props.categoryLabel,
        targetMusclesLabel: source.props.targetMusclesLabel,
        equipmentLabel: source.props.equipmentLabel,
        focusAreas: source.props.focusAreas,
        difficulty: source.props.difficulty,
        locations: [...source.props.locations],
        trackingMode: source.props.trackingMode,
        howToPerform: source.props.howToPerform,
        commonMistakes: source.props.commonMistakes,
        instructions: source.props.instructions.map((s) => ({ ...s })),
        safetyNotes: source.props.safetyNotes,
        thumbnailMediaId: source.props.thumbnailMediaId,
        thumbnailMedia: source.props.thumbnailMedia,
        videoMediaId: source.props.videoMediaId,
        videoMedia: source.props.videoMedia,
        defaultSets: source.props.defaultSets,
        defaultRepsMin: source.props.defaultRepsMin,
        defaultRepsMax: source.props.defaultRepsMax,
        defaultWeightKg: source.props.defaultWeightKg,
        defaultDurationSeconds: source.props.defaultDurationSeconds,
        defaultDistanceMeters: source.props.defaultDistanceMeters,
        defaultRestSeconds: source.props.defaultRestSeconds,
        defaultTempo: source.props.defaultTempo,
        categories: [...source.props.categories],
        muscleGroups: [...source.props.muscleGroups],
        equipment: [...source.props.equipment],
        alternatives: source.props.alternatives.filter((a) => a.id !== copyId),
        createdAt: now,
        updatedAt: now,
      });

      const persisted = await this.exercises.save(entity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EXERCISE',
          entityId: persisted.id,
          action: 'EXERCISE_DUPLICATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { sourceExerciseId: source.id },
        },
        tx,
      );

      return persisted;
    });

    return toExerciseDetailDto(duplicated);
  }
}
