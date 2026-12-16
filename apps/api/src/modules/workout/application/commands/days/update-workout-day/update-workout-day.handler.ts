import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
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
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';
import {
  WORKOUT_DAY_REPOSITORY,
  type WorkoutDayRepository,
} from '@/modules/workout/domain/repositories/workout-day.repository';

import { UpdateWorkoutDayCommand } from './update-workout-day.command';
import { type UpdateWorkoutDayResult } from './update-workout-day.result';

@CommandHandler(UpdateWorkoutDayCommand)
export class UpdateWorkoutDayHandler implements ICommandHandler<
  UpdateWorkoutDayCommand,
  UpdateWorkoutDayResult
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

  async execute(command: UpdateWorkoutDayCommand): Promise<UpdateWorkoutDayResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.workoutDays.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Workout day not found.');
      }

      const nextName = input.name !== undefined ? input.name.trim() : existing.props.name;
      if (input.name !== undefined) {
        const nameTaken = await this.workoutDays.existsByNameCaseInsensitive(
          nextName,
          existing.id,
          tx,
        );
        if (nameTaken) {
          throw new ConflictApplicationException(
            `Workout day "${nextName}" already exists.`,
            WORKOUT_ERROR_CODES.WORKOUT_DAY_NAME_CONFLICT,
          );
        }
      }

      let nextExercises = existing.props.exercises;
      if (input.exerciseIds !== undefined) {
        const uniqueIds = Array.from(new Set(input.exerciseIds));
        const foundExercises = await this.exercises.findManyByIds(uniqueIds, tx);
        const byId = new Map(foundExercises.map((ex) => [ex.id, ex]));

        nextExercises = input.exerciseIds.map((exerciseId, idx) => {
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
      }

      const updated = existing.update({
        name: nextName,
        exercises: nextExercises,
        updatedByAdminId: input.actor.adminUserId,
        updatedAt: now,
      });

      const persisted = await this.workoutDays.save(updated, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_DAY',
          entityId: persisted.id,
          action: 'WORKOUT_DAY_UPDATED',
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
