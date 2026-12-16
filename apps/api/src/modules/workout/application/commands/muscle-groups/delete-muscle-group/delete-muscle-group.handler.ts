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
  MUSCLE_GROUP_REPOSITORY,
  type MuscleGroupRepository,
} from '@/modules/workout/domain/repositories/muscle-group.repository';

import { DeleteMuscleGroupCommand } from './delete-muscle-group.command';
import { type DeleteMuscleGroupResult } from './delete-muscle-group.result';

@CommandHandler(DeleteMuscleGroupCommand)
export class DeleteMuscleGroupHandler implements ICommandHandler<
  DeleteMuscleGroupCommand,
  DeleteMuscleGroupResult
> {
  constructor(
    @Inject(MUSCLE_GROUP_REPOSITORY)
    private readonly muscleGroups: MuscleGroupRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
  ) {}

  async execute(command: DeleteMuscleGroupCommand): Promise<DeleteMuscleGroupResult> {
    const { input } = command;

    await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.muscleGroups.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Muscle group not found.');
      }

      assertCanDeleteReferencedMasterData(
        existing.isReferenced,
        'muscle group',
        WORKOUT_ERROR_CODES.MUSCLE_GROUP_IN_USE,
      );

      await this.muscleGroups.delete(existing.id, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'MUSCLE_GROUP',
          entityId: existing.id,
          action: 'MUSCLE_GROUP_DELETED',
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
