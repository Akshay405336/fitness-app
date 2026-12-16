import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import {
  WORKOUT_AUDIT_LOG_PORT,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';
import { toWorkoutPackageDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import { MediaAssetKind } from '@/modules/workout/domain/enums/workout.enums';
import {
  MEDIA_ASSET_REPOSITORY,
  type MediaAssetRepository,
} from '@/modules/workout/domain/repositories/media-asset.repository';
import {
  WORKOUT_PACKAGE_REPOSITORY,
  type WorkoutPackageRepository,
} from '@/modules/workout/domain/repositories/workout-package.repository';
import {
  WORKOUT_WEEK_REPOSITORY,
  type WorkoutWeekRepository,
} from '@/modules/workout/domain/repositories/workout-week.repository';

import { UpdatePackageCommand } from './update-package.command';
import { type UpdatePackageResult } from './update-package.result';

@CommandHandler(UpdatePackageCommand)
export class UpdatePackageHandler implements ICommandHandler<
  UpdatePackageCommand,
  UpdatePackageResult
> {
  constructor(
    @Inject(WORKOUT_PACKAGE_REPOSITORY)
    private readonly packages: WorkoutPackageRepository,
    @Inject(WORKOUT_WEEK_REPOSITORY)
    private readonly workoutWeeks: WorkoutWeekRepository,
    @Inject(MEDIA_ASSET_REPOSITORY)
    private readonly mediaAssets: MediaAssetRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: UpdatePackageCommand): Promise<UpdatePackageResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.packages.findById(input.packageId, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Workout package not found.');
      }

      let nextName: string | undefined;
      if (input.name !== undefined) {
        nextName = input.name.trim();
        const nameTaken = await this.packages.existsByNameCaseInsensitive(
          nextName,
          existing.id,
          tx,
        );
        if (nameTaken) {
          throw new ConflictApplicationException(
            `Workout package "${nextName}" already exists.`,
            WORKOUT_ERROR_CODES.PACKAGE_TITLE_CONFLICT,
          );
        }
      }

      let nextCoverMediaId = existing.props.coverMediaId;
      let nextCoverMedia = existing.props.coverMedia;
      if (input.coverMediaId !== undefined) {
        if (input.coverMediaId === null) {
          nextCoverMediaId = null;
          nextCoverMedia = null;
        } else {
          const media = await this.mediaAssets.findById(input.coverMediaId, tx);
          if (!media) {
            throw new DomainValidationException('Cover image asset not found.', [
              { field: 'coverMediaId', message: 'Cover image asset not found.' },
            ]);
          }
          if (media.props.mediaKind !== MediaAssetKind.IMAGE) {
            throw new DomainValidationException('Package cover must be an image.', [
              {
                field: 'coverMediaId',
                message: 'Cover media must be an IMAGE asset.',
                code: WORKOUT_ERROR_CODES.MEDIA_UNSUPPORTED_TYPE,
              },
            ]);
          }
          nextCoverMediaId = media.id;
          nextCoverMedia = media;
        }
      }

      let nextWeekItems = undefined;
      if (input.weekIds !== undefined) {
        const uniqueWeekIds = Array.from(new Set(input.weekIds));
        const foundWeeks = await this.workoutWeeks.findManyByIds(uniqueWeekIds, tx);
        const weeksById = new Map(foundWeeks.map((week) => [week.id, week]));

        nextWeekItems = input.weekIds.map((workoutWeekId, idx) => {
          const week = weeksById.get(workoutWeekId);
          if (!week) {
            throw new DomainValidationException(`Workout week "${workoutWeekId}" does not exist.`, [
              { field: 'weekIds', message: 'Selected workout week does not exist.' },
            ]);
          }
          return {
            id: this.idGenerator.generateUuid(),
            sortOrder: idx + 1,
            workoutWeekId,
            workoutWeek: week,
          };
        });
      }

      const nextEntity = existing.update({
        name: nextName,
        description: input.description,
        coverMediaId: nextCoverMediaId,
        coverMedia: nextCoverMedia,
        weekItems: nextWeekItems,
        updatedByAdminId: input.actor.adminUserId,
        updatedAt: now,
      });

      const persisted = await this.packages.save(nextEntity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_PACKAGE',
          entityId: persisted.id,
          action: 'WORKOUT_PACKAGE_UPDATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: {
            name: persisted.props.name,
            totalWeeks: persisted.totalWeeks,
            totalDays: persisted.totalDays,
            totalExercises: persisted.totalExercises,
            totalDurationSeconds: persisted.totalDurationSeconds,
          },
        },
        tx,
      );

      return persisted;
    });

    return toWorkoutPackageDetailDto(saved);
  }
}
