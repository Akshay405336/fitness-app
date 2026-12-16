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
import { toMuscleGroupDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  MUSCLE_GROUP_REPOSITORY,
  type MuscleGroupRepository,
} from '@/modules/workout/domain/repositories/muscle-group.repository';

import { ChangeMuscleGroupStatusCommand } from './change-muscle-group-status.command';
import { type ChangeMuscleGroupStatusResult } from './change-muscle-group-status.result';

@CommandHandler(ChangeMuscleGroupStatusCommand)
export class ChangeMuscleGroupStatusHandler implements ICommandHandler<
  ChangeMuscleGroupStatusCommand,
  ChangeMuscleGroupStatusResult
> {
  constructor(
    @Inject(MUSCLE_GROUP_REPOSITORY)
    private readonly muscleGroups: MuscleGroupRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async execute(command: ChangeMuscleGroupStatusCommand): Promise<ChangeMuscleGroupStatusResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.muscleGroups.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Muscle group not found.');
      }

      const persisted = await this.muscleGroups.save(
        existing.update({ status: input.status, updatedAt: now }),
        tx,
      );

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'MUSCLE_GROUP',
          entityId: persisted.id,
          action: 'MUSCLE_GROUP_STATUS_CHANGED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { status: input.status },
        },
        tx,
      );

      return persisted;
    });

    return toMuscleGroupDto(saved);
  }
}
