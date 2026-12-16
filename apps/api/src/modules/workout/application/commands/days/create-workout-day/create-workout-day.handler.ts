import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import { toWorkoutDayDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import { WorkoutDayEntity } from '@/modules/workout/domain/entities/workout-day.entity';
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';
import {
  WORKOUT_DAY_REPOSITORY,
  type WorkoutDayRepository,
} from '@/modules/workout/domain/repositories/workout-day.repository';

import { CreateWorkoutDayCommand } from './create-workout-day.command';
import { type CreateWorkoutDayResult } from './create-workout-day.result';

@CommandHandler(CreateWorkoutDayCommand)
export class CreateWorkoutDayHandler implements ICommandHandler<
  CreateWorkoutDayCommand,
  CreateWorkoutDayResult
> {
  constructor(
    @Inject(WORKOUT_DAY_REPOSITORY)
    private readonly workoutDays: WorkoutDayRepository,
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

  async execute(command: CreateWorkoutDayCommand): Promise<CreateWorkoutDayResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const trimmedName = input.name.trim();
      const nameTaken = await this.workoutDays.existsByNameCaseInsensitive(
        trimmedName,
        undefined,
        tx,
      );
      if (nameTaken) {
        throw new ConflictApplicationException(
          `Workout day "${trimmedName}" already exists.`,
          WORKOUT_ERROR_CODES.WORKOUT_DAY_NAME_CONFLICT,
        );
      }

      const foundExercises = await this.exercises.findManyByIds(input.exerciseIds, tx);
      const byId = new Map(foundExercises.map((ex) => [ex.id, ex]));

      const orderedItems = input.exerciseIds.map((exerciseId, idx) => {
        const exercise = byId.get(exerciseId);
        if (!exercise) {
          throw new DomainValidationException(
            'One or more selected exercises could not be found in the Exercise Library.',
            [{ field: 'exerciseIds', message: `Unknown exercise: ${exerciseId}` }],
          );
        }
        return {
          id: this.idGenerator.generateUuid(),
          exerciseId,
          sortOrder: idx + 1,
          exercise,
        };
      });

      const entity = WorkoutDayEntity.create({
        id: this.idGenerator.generateUuid(),
        name: trimmedName,
        createdByAdminId: input.actor.adminUserId,
        updatedByAdminId: input.actor.adminUserId,
        exercises: orderedItems,
        createdAt: now,
        updatedAt: now,
      });

      const persisted = await this.workoutDays.save(entity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_DAY',
          entityId: persisted.id,
          action: 'WORKOUT_DAY_CREATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: {
            name: persisted.props.name,
            totalExercises: persisted.totalExercises,
            totalDurationSeconds: persisted.totalDurationSeconds,
          },
        },
        tx,
      );

      return persisted;
    });

    return toWorkoutDayDetailDto(saved);
  }
}
