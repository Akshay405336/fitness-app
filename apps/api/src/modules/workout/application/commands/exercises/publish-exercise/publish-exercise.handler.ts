import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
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

import { PublishExerciseCommand } from './publish-exercise.command';
import { type PublishExerciseResult } from './publish-exercise.result';

@CommandHandler(PublishExerciseCommand)
export class PublishExerciseHandler implements ICommandHandler<
  PublishExerciseCommand,
  PublishExerciseResult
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

  async execute(command: PublishExerciseCommand): Promise<PublishExerciseResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.exercises.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Exercise not found.');
      }

      if (existing.props.instructions.length === 0) {
        throw new BusinessRuleException(
          'Add at least one instruction step before publishing this exercise.',
        );
      }

      const persisted = await this.exercises.save(existing.publish(now), tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EXERCISE',
          entityId: persisted.id,
          action: 'EXERCISE_PUBLISHED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { publishedVersion: persisted.props.publishedVersion },
        },
        tx,
      );

      return persisted;
    });

    return toExerciseDetailDto(saved);
  }
}
