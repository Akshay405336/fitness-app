import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  NUTRITION_AUDIT_LOG_PORT,
  type NutritionAuditLogPort,
} from '@/modules/nutrition/application/ports/nutrition-audit-log.port';
import {
  FOOD_REPOSITORY,
  type FoodRepository,
} from '@/modules/nutrition/domain/repositories/food.repository';

import { DeleteFoodCommand } from './delete-food.command';
import { type DeleteFoodResult } from './delete-food.result';

@CommandHandler(DeleteFoodCommand)
export class DeleteFoodHandler implements ICommandHandler<DeleteFoodCommand, DeleteFoodResult> {
  constructor(
    @Inject(FOOD_REPOSITORY)
    private readonly foods: FoodRepository,
    @Inject(NUTRITION_AUDIT_LOG_PORT)
    private readonly auditLog: NutritionAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
  ) {}

  async execute(command: DeleteFoodCommand): Promise<DeleteFoodResult> {
    const { input } = command;

    await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.foods.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Food item not found.');
      }

      await this.foods.delete(existing.id, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'FOOD',
          entityId: existing.id,
          action: 'FOOD_DELETED',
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
