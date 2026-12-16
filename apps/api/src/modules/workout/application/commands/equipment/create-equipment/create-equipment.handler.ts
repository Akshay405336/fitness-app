import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import { assertUniqueMasterDataNameAndSlug } from '@/modules/workout/application/services/master-data-helpers';
import { toEquipmentDto } from '@/modules/workout/application/services/workout-dto.mapper';
import { EquipmentEntity } from '@/modules/workout/domain/entities/equipment.entity';
import {
  EQUIPMENT_REPOSITORY,
  type EquipmentRepository,
} from '@/modules/workout/domain/repositories/equipment.repository';

import { CreateEquipmentCommand } from './create-equipment.command';
import { type CreateEquipmentResult } from './create-equipment.result';

@CommandHandler(CreateEquipmentCommand)
export class CreateEquipmentHandler implements ICommandHandler<
  CreateEquipmentCommand,
  CreateEquipmentResult
> {
  constructor(
    @Inject(EQUIPMENT_REPOSITORY)
    private readonly equipmentRepo: EquipmentRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: CreateEquipmentCommand): Promise<CreateEquipmentResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const { trimmedName, slug } = await assertUniqueMasterDataNameAndSlug({
        repo: this.equipmentRepo,
        name: input.name,
        slugInput: input.slug,
        nameConflictCode: WORKOUT_ERROR_CODES.EQUIPMENT_NAME_CONFLICT,
        slugConflictCode: WORKOUT_ERROR_CODES.EQUIPMENT_SLUG_CONFLICT,
        entityLabel: 'Equipment item',
        tx,
      });

      const entity = EquipmentEntity.create({
        id: this.idGenerator.generateUuid(),
        name: trimmedName,
        slug,
        description: input.description ?? null,
        displayOrder: input.displayOrder,
        status: input.status,
        createdAt: now,
        updatedAt: now,
      });

      const persisted = await this.equipmentRepo.save(entity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EQUIPMENT',
          entityId: persisted.id,
          action: 'EQUIPMENT_CREATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { name: persisted.props.name, slug: persisted.props.slug },
        },
        tx,
      );

      return persisted;
    });

    return toEquipmentDto(saved);
  }
}
