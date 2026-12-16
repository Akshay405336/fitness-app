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
import { toEquipmentDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  EQUIPMENT_REPOSITORY,
  type EquipmentRepository,
} from '@/modules/workout/domain/repositories/equipment.repository';

import { ChangeEquipmentStatusCommand } from './change-equipment-status.command';
import { type ChangeEquipmentStatusResult } from './change-equipment-status.result';

@CommandHandler(ChangeEquipmentStatusCommand)
export class ChangeEquipmentStatusHandler implements ICommandHandler<
  ChangeEquipmentStatusCommand,
  ChangeEquipmentStatusResult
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
  ) {}

  async execute(command: ChangeEquipmentStatusCommand): Promise<ChangeEquipmentStatusResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.equipmentRepo.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Equipment item not found.');
      }

      const persisted = await this.equipmentRepo.save(
        existing.update({ status: input.status, updatedAt: now }),
        tx,
      );

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EQUIPMENT',
          entityId: persisted.id,
          action: 'EQUIPMENT_STATUS_CHANGED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { status: input.status },
        },
        tx,
      );

      return persisted;
    });

    return toEquipmentDto(saved);
  }
}
