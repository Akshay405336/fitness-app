import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import {
  EXERCISE_REPOSITORY,
  type ExerciseRepository,
} from '@/modules/workout/domain/repositories/exercise.repository';

import { DeleteExerciseCommand } from './delete-exercise.command';
import { type DeleteExerciseResult } from './delete-exercise.result';

@CommandHandler(DeleteExerciseCommand)
export class DeleteExerciseHandler implements ICommandHandler<
  DeleteExerciseCommand,
  DeleteExerciseResult
> {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exercises: ExerciseRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
  ) {}

  async execute(command: DeleteExerciseCommand): Promise<DeleteExerciseResult> {
    const { input } = command;

    await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.exercises.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Exercise not found.');
      }

      if (existing.isReferencedInWorkoutDays) {
        throw new BusinessRuleException(
          'Cannot delete exercise because it is still being used by one or more workout days.',
          WORKOUT_ERROR_CODES.EXERCISE_IN_USE,
        );
      }

      if (existing.isReferencedInPackages) {
        throw new BusinessRuleException(
          'Cannot delete exercise because it is assigned to one or more workout packages. Archive it instead.',
          WORKOUT_ERROR_CODES.EXERCISE_IN_USE,
        );
      }

      await this.exercises.delete(existing.id, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EXERCISE',
          entityId: existing.id,
          action: 'EXERCISE_DELETED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { exerciseCode: existing.props.exerciseCode, name: existing.props.name },
        },
        tx,
      );
    });

    return { deleted: true, id: input.id };
  }
}
