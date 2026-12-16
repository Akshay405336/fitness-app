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
import { toMuscleGroupDto } from '@/modules/workout/application/services/workout-dto.mapper';
import { MuscleGroupEntity } from '@/modules/workout/domain/entities/muscle-group.entity';
import {
  MUSCLE_GROUP_REPOSITORY,
  type MuscleGroupRepository,
} from '@/modules/workout/domain/repositories/muscle-group.repository';

import { CreateMuscleGroupCommand } from './create-muscle-group.command';
import { type CreateMuscleGroupResult } from './create-muscle-group.result';

@CommandHandler(CreateMuscleGroupCommand)
export class CreateMuscleGroupHandler implements ICommandHandler<
  CreateMuscleGroupCommand,
  CreateMuscleGroupResult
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
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: CreateMuscleGroupCommand): Promise<CreateMuscleGroupResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const { trimmedName, slug } = await assertUniqueMasterDataNameAndSlug({
        repo: this.muscleGroups,
        name: input.name,
        slugInput: input.slug,
        nameConflictCode: WORKOUT_ERROR_CODES.MUSCLE_GROUP_NAME_CONFLICT,
        slugConflictCode: WORKOUT_ERROR_CODES.MUSCLE_GROUP_SLUG_CONFLICT,
        entityLabel: 'Muscle group',
        tx,
      });

      const entity = MuscleGroupEntity.create({
        id: this.idGenerator.generateUuid(),
        name: trimmedName,
        slug,
        bodyRegion: input.bodyRegion,
        description: input.description ?? null,
        displayOrder: input.displayOrder,
        status: input.status,
        createdAt: now,
        updatedAt: now,
      });

      const persisted = await this.muscleGroups.save(entity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'MUSCLE_GROUP',
          entityId: persisted.id,
          action: 'MUSCLE_GROUP_CREATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: {
            name: persisted.props.name,
            slug: persisted.props.slug,
            bodyRegion: persisted.props.bodyRegion,
          },
        },
        tx,
      );

      return persisted;
    });

    return toMuscleGroupDto(saved);
  }
}
