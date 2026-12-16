import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import { assertCanDeleteReferencedMasterData } from '@/modules/workout/application/services/master-data-helpers';
import {
  WORKOUT_CATEGORY_REPOSITORY,
  type WorkoutCategoryRepository,
} from '@/modules/workout/domain/repositories/workout-category.repository';

import { DeleteCategoryCommand } from './delete-category.command';
import { type DeleteCategoryResult } from './delete-category.result';

@CommandHandler(DeleteCategoryCommand)
export class DeleteCategoryHandler implements ICommandHandler<
  DeleteCategoryCommand,
  DeleteCategoryResult
> {
  constructor(
    @Inject(WORKOUT_CATEGORY_REPOSITORY)
    private readonly categories: WorkoutCategoryRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
  ) {}

  async execute(command: DeleteCategoryCommand): Promise<DeleteCategoryResult> {
    const { input } = command;

    await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.categories.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Workout category not found.');
      }

      assertCanDeleteReferencedMasterData(
        existing.isReferenced,
        'workout category',
        WORKOUT_ERROR_CODES.CATEGORY_IN_USE,
      );

      await this.categories.delete(existing.id, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_CATEGORY',
          entityId: existing.id,
          action: 'CATEGORY_DELETED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { name: existing.props.name, slug: existing.props.slug },
        },
        tx,
      );
    });

    return { deleted: true, id: input.id };
  }
}
