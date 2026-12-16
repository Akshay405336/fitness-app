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
  WORKOUT_DAY_REPOSITORY,
  type WorkoutDayRepository,
} from '@/modules/workout/domain/repositories/workout-day.repository';

import { DeleteWorkoutDayCommand } from './delete-workout-day.command';
import { type DeleteWorkoutDayResult } from './delete-workout-day.result';

@CommandHandler(DeleteWorkoutDayCommand)
export class DeleteWorkoutDayHandler implements ICommandHandler<
  DeleteWorkoutDayCommand,
  DeleteWorkoutDayResult
> {
  constructor(
    @Inject(WORKOUT_DAY_REPOSITORY)
    private readonly workoutDays: WorkoutDayRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
  ) {}

  async execute(command: DeleteWorkoutDayCommand): Promise<DeleteWorkoutDayResult> {
    const { input } = command;

    await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.workoutDays.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Workout day not found.');
      }

      await this.workoutDays.delete(existing.id, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_DAY',
          entityId: existing.id,
          action: 'WORKOUT_DAY_DELETED',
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
