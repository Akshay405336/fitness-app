import { createHash } from 'node:crypto';
import * as path from 'node:path';

import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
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
import { toMediaAssetDto } from '@/modules/workout/application/services/workout-dto.mapper';
import { MediaAssetEntity } from '@/modules/workout/domain/entities/media-asset.entity';
import {
  MEDIA_ASSET_REPOSITORY,
  type MediaAssetRepository,
} from '@/modules/workout/domain/repositories/media-asset.repository';
import { validateUploadedMediaFile } from '@/modules/workout/domain/services/media-validation.domain-service';

import { UploadMediaCommand } from './upload-media.command';
import { type UploadMediaResult } from './upload-media.result';

@CommandHandler(UploadMediaCommand)
export class UploadMediaHandler implements ICommandHandler<UploadMediaCommand, UploadMediaResult> {
  constructor(
    @Inject(MEDIA_ASSET_REPOSITORY)
    private readonly mediaAssets: MediaAssetRepository,
    @Inject(MEDIA_CONTENT_PORT)
    private readonly mediaContent: MediaContentPort,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: UploadMediaCommand): Promise<UploadMediaResult> {
    const now = this.clock.now();
    const { input } = command;

    const validated = validateUploadedMediaFile({
      buffer: input.buffer,
      declaredMimeType: input.declaredMimeType,
      originalFileName: input.originalFileName,
      purpose: input.purpose,
    });

    const assetId = this.idGenerator.generateUuid();
    const dateSegment = now.toISOString().slice(0, 10);
    const purposeSegment = input.purpose.toLowerCase().replace(/_/g, '-');
    const storageKey = `workout-media/${purposeSegment}/${dateSegment}/${assetId}${validated.extension}`;
    const checksumSha256 = createHash('sha256').update(input.buffer).digest('hex');
    const safeOriginalName = path.basename(input.originalFileName).slice(0, 250) || 'upload';

    await this.mediaContent.putObject({
      key: storageKey,
      buffer: input.buffer,
      contentType: validated.mimeType,
    });

    try {
      const saved = await this.transaction.runInTransaction(async (tx) => {
        const entity = MediaAssetEntity.create({
          id: assetId,
          storageKey,
          provider: this.mediaContent.getActiveProviderName(),
          mediaKind: validated.mediaKind,
          purpose: input.purpose,
          originalFileName: safeOriginalName,
          mimeType: validated.mimeType,
          fileSizeBytes: validated.fileSizeBytes,
          checksumSha256,
          width: input.width ?? null,
          height: input.height ?? null,
          durationSeconds: input.durationSeconds ?? null,
          uploadedByAdminId: input.actor.adminUserId,
          createdAt: now,
          updatedAt: now,
        });

        const persisted = await this.mediaAssets.save(entity, tx);

        await this.auditLog.record(
          {
            adminUserId: input.actor.adminUserId,
            entityType: 'MEDIA_ASSET',
            entityId: persisted.id,
            action: 'MEDIA_UPLOADED',
            requestId: input.actor.requestId,
            ipAddress: input.actor.ipAddress,
            userAgent: input.actor.userAgent,
            metadata: {
              mediaKind: persisted.props.mediaKind,
              purpose: persisted.props.purpose,
              mimeType: persisted.props.mimeType,
              fileSizeBytes: persisted.props.fileSizeBytes,
              provider: persisted.props.provider,
            },
          },
          tx,
        );

        return persisted;
      });

      return toMediaAssetDto(saved);
    } catch (error) {
      await this.mediaContent.deleteObject(storageKey).catch(() => undefined);
      throw error;
    }
  }
}
