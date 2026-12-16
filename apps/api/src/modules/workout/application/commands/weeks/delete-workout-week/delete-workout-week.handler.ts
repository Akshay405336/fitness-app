import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import {
  WORKOUT_WEEK_REPOSITORY,
  type WorkoutWeekRepository,
} from '@/modules/workout/domain/repositories/workout-week.repository';

import { DeleteWorkoutWeekCommand } from './delete-workout-week.command';
import { type DeleteWorkoutWeekResult } from './delete-workout-week.result';

@CommandHandler(DeleteWorkoutWeekCommand)
export class DeleteWorkoutWeekHandler implements ICommandHandler<
  DeleteWorkoutWeekCommand,
  DeleteWorkoutWeekResult
> {
  constructor(
    @Inject(WORKOUT_WEEK_REPOSITORY)
    private readonly workoutWeeks: WorkoutWeekRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
  ) {}

  async execute(command: DeleteWorkoutWeekCommand): Promise<DeleteWorkoutWeekResult> {
    const { input } = command;

    await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.workoutWeeks.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Workout week not found.');
      }

      await this.workoutWeeks.delete(existing.id, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_WEEK',
          entityId: existing.id,
          action: 'WORKOUT_WEEK_DELETED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { name: existing.props.name },
        },
        tx,
      );
    });

    return { deleted: true, id: input.id };
  }
}
