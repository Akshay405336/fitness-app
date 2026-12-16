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
import { toExerciseDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';

import { ArchiveExerciseCommand } from './archive-exercise.command';
import { type ArchiveExerciseResult } from './archive-exercise.result';

@CommandHandler(ArchiveExerciseCommand)
export class ArchiveExerciseHandler implements ICommandHandler<
  ArchiveExerciseCommand,
  ArchiveExerciseResult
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
  ) {}

  async execute(command: ArchiveExerciseCommand): Promise<ArchiveExerciseResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.exercises.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Exercise not found.');
      }

      const persisted = await this.exercises.save(existing.archive(now), tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EXERCISE',
          entityId: persisted.id,
          action: 'EXERCISE_ARCHIVED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
        },
        tx,
      );

      return persisted;
    });

    return toExerciseDetailDto(saved);
  }
}
