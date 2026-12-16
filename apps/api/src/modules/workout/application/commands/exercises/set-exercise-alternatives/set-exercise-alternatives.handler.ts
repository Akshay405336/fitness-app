import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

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

import { SetExerciseAlternativesCommand } from './set-exercise-alternatives.command';
import { type SetExerciseAlternativesResult } from './set-exercise-alternatives.result';

@CommandHandler(SetExerciseAlternativesCommand)
export class SetExerciseAlternativesHandler implements ICommandHandler<
  SetExerciseAlternativesCommand,
  SetExerciseAlternativesResult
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

  async execute(command: SetExerciseAlternativesCommand): Promise<SetExerciseAlternativesResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.exercises.findById(input.exerciseId, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Exercise not found.');
      }

      const alternatives = await this.relationResolver.resolveAlternatives(
        existing.id,
        input.alternatives,
        tx,
      );

      const persisted = await this.exercises.save(
        existing.update({ alternatives, updatedAt: now }),
        tx,
      );

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EXERCISE',
          entityId: persisted.id,
          action: 'EXERCISE_ALTERNATIVES_UPDATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { alternativeCount: alternatives.length },
        },
        tx,
      );

      return persisted;
    });

    return toExerciseDetailDto(saved);
  }
}
