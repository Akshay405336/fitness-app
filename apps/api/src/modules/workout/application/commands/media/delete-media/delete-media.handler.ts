import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  MEDIA_CONTENT_PORT,
  type MediaContentPort,
} from '@/modules/workout/application/ports/media-content.port';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import {
  MEDIA_ASSET_REPOSITORY,
  type MediaAssetRepository,
} from '@/modules/workout/domain/repositories/media-asset.repository';

import { DeleteMediaCommand } from './delete-media.command';
import { type DeleteMediaResult } from './delete-media.result';

@CommandHandler(DeleteMediaCommand)
export class DeleteMediaHandler implements ICommandHandler<DeleteMediaCommand, DeleteMediaResult> {
  constructor(
    @Inject(MEDIA_ASSET_REPOSITORY)
    private readonly mediaAssets: MediaAssetRepository,
    @Inject(MEDIA_CONTENT_PORT)
    private readonly mediaContent: MediaContentPort,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
  ) {}

  async execute(command: DeleteMediaCommand): Promise<DeleteMediaResult> {
    const { input } = command;

    const deletedStorageKey = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.mediaAssets.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Media asset not found.');
      }

      if (existing.isReferenced) {
        throw new BusinessRuleException(
          'Cannot delete media asset because it is currently referenced by an exercise or workout package.',
          WORKOUT_ERROR_CODES.MEDIA_ASSET_IN_USE,
        );
      }

      await this.mediaAssets.delete(existing.id, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'MEDIA_ASSET',
          entityId: existing.id,
          action: 'MEDIA_DELETED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: { storageKey: existing.props.storageKey },
        },
        tx,
      );

      return existing.props.storageKey;
    });

    await this.mediaContent.deleteObject(deletedStorageKey).catch(() => undefined);

    return { deleted: true, id: input.id };
  }
}
