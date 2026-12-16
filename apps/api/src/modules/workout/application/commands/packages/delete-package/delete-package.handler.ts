import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import {
  WORKOUT_PACKAGE_REPOSITORY,
  type WorkoutPackageRepository,
} from '@/modules/workout/domain/repositories/workout-package.repository';

import { DeletePackageCommand } from './delete-package.command';
import { type DeletePackageResult } from './delete-package.result';

@CommandHandler(DeletePackageCommand)
export class DeletePackageHandler implements ICommandHandler<
  DeletePackageCommand,
  DeletePackageResult
> {
  constructor(
    @Inject(WORKOUT_PACKAGE_REPOSITORY)
    private readonly packages: WorkoutPackageRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
  ) {}

  async execute(command: DeletePackageCommand): Promise<DeletePackageResult> {
    const { input } = command;

    await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.packages.findById(input.packageId, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Workout package not found.');
      }

      await this.packages.delete(existing.id, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_PACKAGE',
          entityId: existing.id,
          action: 'WORKOUT_PACKAGE_DELETED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: {
            packageCode: existing.props.packageCode,
            name: existing.props.name,
          },
        },
        tx,
      );
    });

    return { deleted: true, id: input.packageId };
  }
}
