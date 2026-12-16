import { NUTRITION_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  NUTRITION_AUDIT_LOG_PORT,
  type NutritionAuditLogPort,
} from '@/modules/nutrition/application/ports/nutrition-audit-log.port';
import { toNutrientDto } from '@/modules/nutrition/application/services/nutrition-dto.mapper';
import {
  NUTRIENT_REPOSITORY,
  type NutrientRepository,
} from '@/modules/nutrition/domain/repositories/nutrient.repository';

import { UpdateNutrientCommand } from './update-nutrient.command';
import { type UpdateNutrientResult } from './update-nutrient.result';

@CommandHandler(UpdateNutrientCommand)
export class UpdateNutrientHandler implements ICommandHandler<
  UpdateNutrientCommand,
  UpdateNutrientResult
> {
  constructor(
    @Inject(NUTRIENT_REPOSITORY)
    private readonly nutrients: NutrientRepository,
    @Inject(NUTRITION_AUDIT_LOG_PORT)
    private readonly auditLog: NutritionAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async execute(command: UpdateNutrientCommand): Promise<UpdateNutrientResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.nutrients.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Nutrient not found.');
      }

      let nextName: string | undefined;
      if (input.name !== undefined) {
        nextName = input.name.trim();
        const nameTaken = await this.nutrients.existsByNameCaseInsensitive(
          nextName,
          existing.id,
          tx,
        );
        if (nameTaken) {
          throw new ConflictApplicationException(
            `Nutrient "${nextName}" already exists.`,
            NUTRITION_ERROR_CODES.NUTRIENT_NAME_CONFLICT,
          );
        }
      }

      const nextEntity = existing.update({
        name: nextName,
        unit: input.unit,
        description: input.description,
        updatedByAdminId: input.actor.adminUserId,
        updatedAt: now,
      });

      const persisted = await this.nutrients.save(nextEntity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'NUTRIENT',
          entityId: persisted.id,
          action: 'NUTRIENT_UPDATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { name: persisted.props.name, unit: persisted.props.unit },
        },
        tx,
      );

      return persisted;
    });

    return toNutrientDto(saved);
  }
}
