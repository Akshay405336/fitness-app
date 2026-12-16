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
import { toWorkoutCategoryDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_CATEGORY_REPOSITORY,
  type WorkoutCategoryRepository,
} from '@/modules/workout/domain/repositories/workout-category.repository';

import { ChangeCategoryStatusCommand } from './change-category-status.command';
import { type ChangeCategoryStatusResult } from './change-category-status.result';

@CommandHandler(ChangeCategoryStatusCommand)
export class ChangeCategoryStatusHandler implements ICommandHandler<
  ChangeCategoryStatusCommand,
  ChangeCategoryStatusResult
> {
  constructor(
    @Inject(WORKOUT_CATEGORY_REPOSITORY)
    private readonly categories: WorkoutCategoryRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async execute(command: ChangeCategoryStatusCommand): Promise<ChangeCategoryStatusResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.categories.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Workout category not found.');
      }

      const persisted = await this.categories.save(
        existing.update({ status: input.status, updatedAt: now }),
        tx,
      );

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_CATEGORY',
          entityId: persisted.id,
          action: 'CATEGORY_STATUS_CHANGED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { status: input.status },
        },
        tx,
      );

      return persisted;
    });

    return toWorkoutCategoryDto(saved);
  }
}
