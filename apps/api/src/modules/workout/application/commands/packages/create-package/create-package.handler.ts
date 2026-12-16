import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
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
import { WorkoutPackageEntity } from '@/modules/workout/domain/entities/workout-package.entity';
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
import { CodeVo } from '@/modules/workout/domain/value-objects/code.vo';
import { SlugVo } from '@/modules/workout/domain/value-objects/slug.vo';

import { CreatePackageCommand } from './create-package.command';
import { type CreatePackageResult } from './create-package.result';

@CommandHandler(CreatePackageCommand)
export class CreatePackageHandler implements ICommandHandler<
  CreatePackageCommand,
  CreatePackageResult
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

  async execute(command: CreatePackageCommand): Promise<CreatePackageResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const name = input.name.trim();
      const nameTaken = await this.packages.existsByNameCaseInsensitive(name, undefined, tx);
      if (nameTaken) {
        throw new ConflictApplicationException(
          `Workout package "${name}" already exists.`,
          WORKOUT_ERROR_CODES.PACKAGE_TITLE_CONFLICT,
        );
      }

      const baseSlug = SlugVo.generateFromText(name, 'package').value;
      let slug = baseSlug;
      if (await this.packages.existsBySlug(slug, undefined, tx)) {
        slug = `${baseSlug.slice(0, 140)}-${this.idGenerator.generateUuid().slice(0, 8)}`;
      }

      let packageCode = CodeVo.generate('PKG', name).value;
      if (await this.packages.existsByCodeCaseInsensitive(packageCode, undefined, tx)) {
        packageCode = `${packageCode.slice(0, 50)}-${this.idGenerator.generateUuid().slice(0, 6).toUpperCase()}`;
      }

      let coverMedia = null;
      if (input.coverMediaId) {
        coverMedia = await this.mediaAssets.findById(input.coverMediaId, tx);
        if (!coverMedia) {
          throw new DomainValidationException('Cover image asset not found.', [
            { field: 'coverMediaId', message: 'Cover image asset not found.' },
          ]);
        }
        if (coverMedia.props.mediaKind !== MediaAssetKind.IMAGE) {
          throw new DomainValidationException('Package cover must be an image.', [
            {
              field: 'coverMediaId',
              message: 'Cover media must be an IMAGE asset.',
              code: WORKOUT_ERROR_CODES.MEDIA_UNSUPPORTED_TYPE,
            },
          ]);
        }
      }

      const uniqueWeekIds = Array.from(new Set(input.weekIds));
      const foundWeeks = await this.workoutWeeks.findManyByIds(uniqueWeekIds, tx);
      const weeksById = new Map(foundWeeks.map((week) => [week.id, week]));

      const weekItems = input.weekIds.map((workoutWeekId, idx) => {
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

      const entity = WorkoutPackageEntity.create({
        id: this.idGenerator.generateUuid(),
        packageCode,
        slug,
        name,
        description: input.description ?? null,
        coverMediaId: coverMedia?.id ?? null,
        coverMedia,
        weekItems,
        createdByAdminId: input.actor.adminUserId,
        updatedByAdminId: input.actor.adminUserId,
        createdAt: now,
        updatedAt: now,
      });

      const persisted = await this.packages.save(entity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_PACKAGE',
          entityId: persisted.id,
          action: 'WORKOUT_PACKAGE_CREATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: {
            packageCode: persisted.props.packageCode,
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
