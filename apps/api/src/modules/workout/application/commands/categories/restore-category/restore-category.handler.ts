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

import { RestoreCategoryCommand } from './restore-category.command';
import { type RestoreCategoryResult } from './restore-category.result';

@CommandHandler(RestoreCategoryCommand)
export class RestoreCategoryHandler implements ICommandHandler<
  RestoreCategoryCommand,
  RestoreCategoryResult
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

  async execute(command: RestoreCategoryCommand): Promise<RestoreCategoryResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.categories.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Workout category not found.');
      }

      const persisted = await this.categories.save(existing.restore(now), tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_CATEGORY',
          entityId: persisted.id,
          action: 'CATEGORY_RESTORED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
        },
        tx,
      );

      return persisted;
    });

    return toWorkoutCategoryDto(saved);
  }
}
