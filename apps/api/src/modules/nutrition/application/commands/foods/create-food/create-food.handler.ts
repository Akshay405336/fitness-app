import { NUTRITION_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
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
import { FoodEntity } from '@/modules/nutrition/domain/entities/food.entity';
import {
  FOOD_REPOSITORY,
  type FoodRepository,
} from '@/modules/nutrition/domain/repositories/food.repository';
import {
  NUTRIENT_REPOSITORY,
  type NutrientRepository,
} from '@/modules/nutrition/domain/repositories/nutrient.repository';

import { CreateFoodCommand } from './create-food.command';
import { type CreateFoodResult } from './create-food.result';

@CommandHandler(CreateFoodCommand)
export class CreateFoodHandler implements ICommandHandler<CreateFoodCommand, CreateFoodResult> {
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

  async execute(command: CreateFoodCommand): Promise<CreateFoodResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const name = input.name.trim();
      const nameTaken = await this.foods.existsByNameCaseInsensitive(name, undefined, tx);
      if (nameTaken) {
        throw new ConflictApplicationException(
          `Food "${name}" already exists.`,
          NUTRITION_ERROR_CODES.FOOD_NAME_CONFLICT,
        );
      }

      const uniqueNutrientIds = Array.from(new Set(input.nutrientValues.map((n) => n.nutrientId)));
      const foundNutrients = await this.nutrients.findManyByIds(uniqueNutrientIds, tx);
      const nutrientsById = new Map(foundNutrients.map((n) => [n.id, n]));

      const nutrientValues = input.nutrientValues.map((item) => {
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

      const entity = FoodEntity.create({
        id: this.idGenerator.generateUuid(),
        name,
        baseQuantityGrams: input.baseQuantityGrams,
        description: input.description ?? null,
        nutrientValues,
        createdByAdminId: input.actor.adminUserId,
        updatedByAdminId: input.actor.adminUserId,
        createdAt: now,
        updatedAt: now,
      });

      const persisted = await this.foods.save(entity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'FOOD',
          entityId: persisted.id,
          action: 'FOOD_CREATED',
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
