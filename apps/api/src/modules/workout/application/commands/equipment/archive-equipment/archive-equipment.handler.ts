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

import { ArchiveEquipmentCommand } from './archive-equipment.command';
import { type ArchiveEquipmentResult } from './archive-equipment.result';

@CommandHandler(ArchiveEquipmentCommand)
export class ArchiveEquipmentHandler implements ICommandHandler<
  ArchiveEquipmentCommand,
  ArchiveEquipmentResult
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

  async execute(command: ArchiveEquipmentCommand): Promise<ArchiveEquipmentResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.equipmentRepo.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Equipment item not found.');
      }

      const persisted = await this.equipmentRepo.save(existing.archive(now), tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EQUIPMENT',
          entityId: persisted.id,
          action: 'EQUIPMENT_ARCHIVED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
        },
        tx,
      );

      return persisted;
    });

    return toEquipmentDto(saved);
  }
}
