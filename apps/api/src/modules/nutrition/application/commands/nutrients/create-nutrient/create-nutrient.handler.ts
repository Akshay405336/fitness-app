import { NUTRITION_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  NUTRITION_AUDIT_LOG_PORT,
  type NutritionAuditLogPort,
} from '@/modules/nutrition/application/ports/nutrition-audit-log.port';
import { toNutrientDto } from '@/modules/nutrition/application/services/nutrition-dto.mapper';
import {
  deriveCanonicalNutrientCode,
  NutrientEntity,
} from '@/modules/nutrition/domain/entities/nutrient.entity';
import {
  NUTRIENT_REPOSITORY,
  type NutrientRepository,
} from '@/modules/nutrition/domain/repositories/nutrient.repository';

import { CreateNutrientCommand } from './create-nutrient.command';
import { type CreateNutrientResult } from './create-nutrient.result';

@CommandHandler(CreateNutrientCommand)
export class CreateNutrientHandler implements ICommandHandler<
  CreateNutrientCommand,
  CreateNutrientResult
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
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: CreateNutrientCommand): Promise<CreateNutrientResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const name = input.name.trim();
      const nameTaken = await this.nutrients.existsByNameCaseInsensitive(name, undefined, tx);
      if (nameTaken) {
        throw new ConflictApplicationException(
          `Nutrient "${name}" already exists.`,
          NUTRITION_ERROR_CODES.NUTRIENT_NAME_CONFLICT,
        );
      }

      const baseCode = deriveCanonicalNutrientCode(name);
      let code = baseCode;
      if (await this.nutrients.existsByCode(code, undefined, tx)) {
        code = `${baseCode.slice(0, 60)}_${this.idGenerator.generateUuid().slice(0, 8).toUpperCase()}`;
      }

      const entity = NutrientEntity.create({
        id: this.idGenerator.generateUuid(),
        code,
        name,
        unit: input.unit,
        description: input.description ?? null,
        referencedFoodCount: 0,
        createdByAdminId: input.actor.adminUserId,
        updatedByAdminId: input.actor.adminUserId,
        createdAt: now,
        updatedAt: now,
      });

      const persisted = await this.nutrients.save(entity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'NUTRIENT',
          entityId: persisted.id,
          action: 'NUTRIENT_CREATED',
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
