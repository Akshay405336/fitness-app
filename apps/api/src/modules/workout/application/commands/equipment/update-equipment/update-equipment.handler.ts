import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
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
import { SlugVo } from '@/modules/workout/domain/value-objects/slug.vo';

import { UpdateEquipmentCommand } from './update-equipment.command';
import { type UpdateEquipmentResult } from './update-equipment.result';

@CommandHandler(UpdateEquipmentCommand)
export class UpdateEquipmentHandler implements ICommandHandler<
  UpdateEquipmentCommand,
  UpdateEquipmentResult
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

  async execute(command: UpdateEquipmentCommand): Promise<UpdateEquipmentResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.equipmentRepo.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Equipment item not found.');
      }

      let nextSlug = existing.props.slug;
      if (input.slug !== undefined) {
        nextSlug = SlugVo.fromRaw(input.slug, 'slug').value;
        const slugTaken = await this.equipmentRepo.existsBySlug(nextSlug, existing.id, tx);
        if (slugTaken) {
          throw new ConflictApplicationException(
            `Equipment item with slug "${nextSlug}" already exists.`,
            WORKOUT_ERROR_CODES.EQUIPMENT_SLUG_CONFLICT,
          );
        }
      }

      if (input.name !== undefined) {
        const trimmedName = input.name.trim();
        const nameTaken = await this.equipmentRepo.existsByNameCaseInsensitive(
          trimmedName,
          existing.id,
          tx,
        );
        if (nameTaken) {
          throw new ConflictApplicationException(
            `Equipment item with name "${trimmedName}" already exists.`,
            WORKOUT_ERROR_CODES.EQUIPMENT_NAME_CONFLICT,
          );
        }
      }

      const persisted = await this.equipmentRepo.save(
        existing.update({
          name: input.name,
          slug: nextSlug,
          description: input.description,
          displayOrder: input.displayOrder,
          status: input.status,
          updatedAt: now,
        }),
        tx,
      );

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'EQUIPMENT',
          entityId: persisted.id,
          action: 'EQUIPMENT_UPDATED',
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
