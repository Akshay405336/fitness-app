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
import { toWorkoutCategoryDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_CATEGORY_REPOSITORY,
  type WorkoutCategoryRepository,
} from '@/modules/workout/domain/repositories/workout-category.repository';
import { SlugVo } from '@/modules/workout/domain/value-objects/slug.vo';

import { UpdateCategoryCommand } from './update-category.command';
import { type UpdateCategoryResult } from './update-category.result';

@CommandHandler(UpdateCategoryCommand)
export class UpdateCategoryHandler implements ICommandHandler<
  UpdateCategoryCommand,
  UpdateCategoryResult
> {
  constructor(
    @Inject(WORKOUT_CATEGORY_REPOSITORY)
    private readonly categories: WorkoutCategoryRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async execute(command: UpdateCategoryCommand): Promise<UpdateCategoryResult> {
    const now = this.clock.now();
    const { input } = command;

    const updated = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.categories.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Workout category not found.');
      }

      let nextSlug = existing.props.slug;
      if (input.slug !== undefined) {
        nextSlug = SlugVo.fromRaw(input.slug, 'slug').value;
        const slugTaken = await this.categories.existsBySlug(nextSlug, existing.id, tx);
        if (slugTaken) {
          throw new ConflictApplicationException(
            `Workout category with slug "${nextSlug}" already exists.`,
            WORKOUT_ERROR_CODES.CATEGORY_SLUG_CONFLICT,
          );
        }
      }

      if (input.name !== undefined) {
        const trimmedName = input.name.trim();
        const nameTaken = await this.categories.existsByNameCaseInsensitive(
          trimmedName,
          existing.id,
          tx,
        );
        if (nameTaken) {
          throw new ConflictApplicationException(
            `Workout category with name "${trimmedName}" already exists.`,
            WORKOUT_ERROR_CODES.CATEGORY_NAME_CONFLICT,
          );
        }
      }

      const mutated = existing.update({
        name: input.name,
        slug: nextSlug,
        description: input.description,
        displayOrder: input.displayOrder,
        status: input.status,
        updatedAt: now,
      });

      const persisted = await this.categories.save(mutated, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_CATEGORY',
          entityId: persisted.id,
          action: 'CATEGORY_UPDATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { name: persisted.props.name, slug: persisted.props.slug },
        },
        tx,
      );

      return persisted;
    });

    return toWorkoutCategoryDto(updated);
  }
}
