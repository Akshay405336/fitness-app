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
  EQUIPMENT_REPOSITORY,
  type EquipmentRepository,
} from '@/modules/workout/domain/repositories/equipment.repository';

import { DeleteEquipmentCommand } from './delete-equipment.command';
import { type DeleteEquipmentResult } from './delete-equipment.result';

@CommandHandler(DeleteEquipmentCommand)
export class DeleteEquipmentHandler implements ICommandHandler<
  DeleteEquipmentCommand,
  DeleteEquipmentResult
> {
  constructor(
    @Inject(EQUIPMENT_REPOSITORY)
    private readonly equipmentRepo: EquipmentRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
  ) {}

  async execute(command: DeleteEquipmentCommand): Promise<DeleteEquipmentResult> {
    const { input } = command;

    await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.equipmentRepo.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Equipment item not found.');
      }

      assertCanDeleteReferencedMasterData(
        existing.isReferenced,
        'equipment item',
        WORKOUT_ERROR_CODES.EQUIPMENT_IN_USE,
      );

      await this.equipmentRepo.delete(existing.id, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EQUIPMENT',
          entityId: existing.id,
          action: 'EQUIPMENT_DELETED',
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
