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
import { toMuscleGroupDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  MUSCLE_GROUP_REPOSITORY,
  type MuscleGroupRepository,
} from '@/modules/workout/domain/repositories/muscle-group.repository';
import { SlugVo } from '@/modules/workout/domain/value-objects/slug.vo';

import { UpdateMuscleGroupCommand } from './update-muscle-group.command';
import { type UpdateMuscleGroupResult } from './update-muscle-group.result';

@CommandHandler(UpdateMuscleGroupCommand)
export class UpdateMuscleGroupHandler implements ICommandHandler<
  UpdateMuscleGroupCommand,
  UpdateMuscleGroupResult
> {
  constructor(
    @Inject(MUSCLE_GROUP_REPOSITORY)
    private readonly muscleGroups: MuscleGroupRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async execute(command: UpdateMuscleGroupCommand): Promise<UpdateMuscleGroupResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.muscleGroups.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Muscle group not found.');
      }

      let nextSlug = existing.props.slug;
      if (input.slug !== undefined) {
        nextSlug = SlugVo.fromRaw(input.slug, 'slug').value;
        const slugTaken = await this.muscleGroups.existsBySlug(nextSlug, existing.id, tx);
        if (slugTaken) {
          throw new ConflictApplicationException(
            `Muscle group with slug "${nextSlug}" already exists.`,
            WORKOUT_ERROR_CODES.MUSCLE_GROUP_SLUG_CONFLICT,
          );
        }
      }

      if (input.name !== undefined) {
        const trimmedName = input.name.trim();
        const nameTaken = await this.muscleGroups.existsByNameCaseInsensitive(
          trimmedName,
          existing.id,
          tx,
        );
        if (nameTaken) {
          throw new ConflictApplicationException(
            `Muscle group with name "${trimmedName}" already exists.`,
            WORKOUT_ERROR_CODES.MUSCLE_GROUP_NAME_CONFLICT,
          );
        }
      }

      const persisted = await this.muscleGroups.save(
        existing.update({
          name: input.name,
          slug: nextSlug,
          bodyRegion: input.bodyRegion,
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
          entityType: 'MUSCLE_GROUP',
          entityId: persisted.id,
          action: 'MUSCLE_GROUP_UPDATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { name: persisted.props.name, slug: persisted.props.slug },
        },
        tx,
      );

      return persisted;
    });

    return toMuscleGroupDto(saved);
  }
}
