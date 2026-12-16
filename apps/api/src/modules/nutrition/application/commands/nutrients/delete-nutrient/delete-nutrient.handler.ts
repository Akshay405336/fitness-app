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
  NUTRIENT_REPOSITORY,
  type NutrientRepository,
} from '@/modules/nutrition/domain/repositories/nutrient.repository';

import { DeleteNutrientCommand } from './delete-nutrient.command';
import { type DeleteNutrientResult } from './delete-nutrient.result';

@CommandHandler(DeleteNutrientCommand)
export class DeleteNutrientHandler implements ICommandHandler<
  DeleteNutrientCommand,
  DeleteNutrientResult
> {
  constructor(
    @Inject(NUTRIENT_REPOSITORY)
    private readonly nutrients: NutrientRepository,
    @Inject(NUTRITION_AUDIT_LOG_PORT)
    private readonly auditLog: NutritionAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
  ) {}

  async execute(command: DeleteNutrientCommand): Promise<DeleteNutrientResult> {
    const { input } = command;

    await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.nutrients.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Nutrient not found.');
      }

      await this.nutrients.delete(existing.id, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'NUTRIENT',
          entityId: existing.id,
          action: 'NUTRIENT_DELETED',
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
