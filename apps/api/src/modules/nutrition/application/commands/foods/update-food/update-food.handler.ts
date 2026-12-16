import { NUTRITION_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import {
  NUTRITION_AUDIT_LOG_PORT,
  type NutritionAuditLogPort,
} from '@/modules/nutrition/application/ports/nutrition-audit-log.port';
import { toFoodDto } from '@/modules/nutrition/application/services/nutrition-dto.mapper';
import {
  FOOD_REPOSITORY,
  type FoodRepository,
} from '@/modules/nutrition/domain/repositories/food.repository';
import {
  NUTRIENT_REPOSITORY,
  type NutrientRepository,
} from '@/modules/nutrition/domain/repositories/nutrient.repository';

import { UpdateFoodCommand } from './update-food.command';
import { type UpdateFoodResult } from './update-food.result';

@CommandHandler(UpdateFoodCommand)
export class UpdateFoodHandler implements ICommandHandler<UpdateFoodCommand, UpdateFoodResult> {
  constructor(
    @Inject(FOOD_REPOSITORY)
    private readonly foods: FoodRepository,
    @Inject(NUTRIENT_REPOSITORY)
    private readonly nutrients: NutrientRepository,
    @Inject(NUTRITION_AUDIT_LOG_PORT)
    private readonly auditLog: NutritionAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: UpdateFoodCommand): Promise<UpdateFoodResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.foods.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Food item not found.');
      }

      let nextName: string | undefined;
      if (input.name !== undefined) {
        nextName = input.name.trim();
        const nameTaken = await this.foods.existsByNameCaseInsensitive(nextName, existing.id, tx);
        if (nameTaken) {
          throw new ConflictApplicationException(
            `Food "${nextName}" already exists.`,
            NUTRITION_ERROR_CODES.FOOD_NAME_CONFLICT,
          );
        }
      }

      let nextNutrientValues = undefined;
      if (input.nutrientValues !== undefined) {
        const uniqueIds = Array.from(new Set(input.nutrientValues.map((n) => n.nutrientId)));
        const foundNutrients = await this.nutrients.findManyByIds(uniqueIds, tx);
        const nutrientsById = new Map(foundNutrients.map((n) => [n.id, n]));

        nextNutrientValues = input.nutrientValues.map((item) => {
          const nutrient = nutrientsById.get(item.nutrientId);
          if (!nutrient) {
            throw new DomainValidationException(`Nutrient "${item.nutrientId}" does not exist.`, [
              { field: 'nutrientValues', message: 'Selected nutrient does not exist.' },
            ]);
          }
          return {
            id: this.idGenerator.generateUuid(),
            nutrientId: nutrient.id,
            value: item.value,
            nutrient,
          };
        });
      }

      const nextEntity = existing.update({
        name: nextName,
        baseQuantityGrams: input.baseQuantityGrams,
        description: input.description,
        nutrientValues: nextNutrientValues,
        updatedByAdminId: input.actor.adminUserId,
        updatedAt: now,
      });

      const persisted = await this.foods.save(nextEntity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'FOOD',
          entityId: persisted.id,
          action: 'FOOD_UPDATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: {
            name: persisted.props.name,
            baseQuantityGrams: persisted.props.baseQuantityGrams,
            nutrientCount: persisted.props.nutrientValues.length,
          },
        },
        tx,
      );

      return persisted;
    });

    return toFoodDto(saved);
  }
}
