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
import { toWorkoutWeekDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  WORKOUT_DAY_REPOSITORY,
  type WorkoutDayRepository,
} from '@/modules/workout/domain/repositories/workout-day.repository';
import {
  WORKOUT_WEEK_REPOSITORY,
  type WorkoutWeekRepository,
} from '@/modules/workout/domain/repositories/workout-week.repository';

import { UpdateWorkoutWeekCommand } from './update-workout-week.command';
import { type UpdateWorkoutWeekResult } from './update-workout-week.result';

@CommandHandler(UpdateWorkoutWeekCommand)
export class UpdateWorkoutWeekHandler implements ICommandHandler<
  UpdateWorkoutWeekCommand,
  UpdateWorkoutWeekResult
> {
  constructor(
    @Inject(WORKOUT_WEEK_REPOSITORY)
    private readonly workoutWeeks: WorkoutWeekRepository,
    @Inject(WORKOUT_DAY_REPOSITORY)
    private readonly workoutDays: WorkoutDayRepository,
    @Inject(WORKOUT_AUDIT_LOG_PORT)
    private readonly auditLog: WorkoutAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: UpdateWorkoutWeekCommand): Promise<UpdateWorkoutWeekResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const existing = await this.workoutWeeks.findById(input.id, tx);
      if (!existing) {
        throw new ResourceNotFoundException('Workout week not found.');
      }

      const nextName = input.name !== undefined ? input.name.trim() : existing.props.name;
      if (input.name !== undefined) {
        const nameTaken = await this.workoutWeeks.existsByNameCaseInsensitive(
          nextName,
          existing.id,
          tx,
        );
        if (nameTaken) {
          throw new ConflictApplicationException(
            `Workout week "${nextName}" already exists.`,
            WORKOUT_ERROR_CODES.WORKOUT_WEEK_NAME_CONFLICT,
          );
        }
      }

      let nextDays = existing.props.days;
      if (input.days !== undefined) {
        const requestedDayIds = Array.from(
          new Set(
            input.days
              .filter((slot) => !slot.isRestDay && Boolean(slot.workoutDayId))
              .map((slot) => slot.workoutDayId as string),
          ),
        );
        const foundDays = await this.workoutDays.findManyByIds(requestedDayIds, tx);
        const dayById = new Map(foundDays.map((day) => [day.id, day]));

        nextDays = input.days.map((slot) => {
          if (slot.isRestDay) {
            return {
              id: this.idGenerator.generateUuid(),
              dayPosition: slot.dayPosition,
              isRestDay: true,
              workoutDayId: null,
              workoutDay: null,
            };
          }
          const dayId = slot.workoutDayId ?? null;
          const referencedDay = dayId ? dayById.get(dayId) : undefined;
          if (!referencedDay) {
            throw new DomainValidationException(
              `Workout day selected for Day ${slot.dayPosition} could not be found.`,
              [{ field: 'days', message: `Unknown workout day for Day ${slot.dayPosition}.` }],
            );
          }
          return {
            id: this.idGenerator.generateUuid(),
            dayPosition: slot.dayPosition,
            isRestDay: false,
            workoutDayId: referencedDay.id,
            workoutDay: referencedDay,
          };
        });
      }

      const updated = existing.update({
        name: nextName,
        days: nextDays,
        updatedByAdminId: input.actor.adminUserId,
        updatedAt: now,
      });

      const persisted = await this.workoutWeeks.save(updated, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_WEEK',
          entityId: persisted.id,
          action: 'WORKOUT_WEEK_UPDATED',
          requestId: input.actor.requestId,
          ipAddress: input.actor.ipAddress,
          userAgent: input.actor.userAgent,
          metadata: {
            name: persisted.props.name,
            totalWorkoutDays: persisted.totalWorkoutDays,
            totalRestDays: persisted.totalRestDays,
            totalExercises: persisted.totalExercises,
            totalDurationSeconds: persisted.totalDurationSeconds,
          },
        },
        tx,
      );

      return persisted;
    });

    return toWorkoutWeekDetailDto(saved);
  }
}
