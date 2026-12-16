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
import { toWorkoutCategoryDto } from '@/modules/workout/application/services/workout-dto.mapper';
import { WorkoutCategoryEntity } from '@/modules/workout/domain/entities/workout-category.entity';
import {
  WORKOUT_CATEGORY_REPOSITORY,
  type WorkoutCategoryRepository,
} from '@/modules/workout/domain/repositories/workout-category.repository';

import { CreateCategoryCommand } from './create-category.command';
import { type CreateCategoryResult } from './create-category.result';

@CommandHandler(CreateCategoryCommand)
export class CreateCategoryHandler implements ICommandHandler<
  CreateCategoryCommand,
  CreateCategoryResult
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
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: CreateCategoryCommand): Promise<CreateCategoryResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const { trimmedName, slug } = await assertUniqueMasterDataNameAndSlug({
        repo: this.categories,
        name: input.name,
        slugInput: input.slug,
        nameConflictCode: WORKOUT_ERROR_CODES.CATEGORY_NAME_CONFLICT,
        slugConflictCode: WORKOUT_ERROR_CODES.CATEGORY_SLUG_CONFLICT,
        entityLabel: 'Workout category',
        tx,
      });

      const entity = WorkoutCategoryEntity.create({
        id: this.idGenerator.generateUuid(),
        name: trimmedName,
        slug,
        description: input.description ?? null,
        displayOrder: input.displayOrder,
        status: input.status,
        createdAt: now,
        updatedAt: now,
      });

      const persisted = await this.categories.save(entity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_CATEGORY',
          entityId: persisted.id,
          action: 'CATEGORY_CREATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { name: persisted.props.name, slug: persisted.props.slug },
        },
        tx,
      );

      return persisted;
    });

    return toWorkoutCategoryDto(saved);
  }
}
