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
import { toWorkoutWeekDetailDto } from '@/modules/workout/application/services/workout-dto.mapper';
import { WorkoutWeekEntity } from '@/modules/workout/domain/entities/workout-week.entity';
import {
  WORKOUT_DAY_REPOSITORY,
  type WorkoutDayRepository,
} from '@/modules/workout/domain/repositories/workout-day.repository';
import {
  WORKOUT_WEEK_REPOSITORY,
  type WorkoutWeekRepository,
} from '@/modules/workout/domain/repositories/workout-week.repository';

import { CreateWorkoutWeekCommand } from './create-workout-week.command';
import { type CreateWorkoutWeekResult } from './create-workout-week.result';

@CommandHandler(CreateWorkoutWeekCommand)
export class CreateWorkoutWeekHandler implements ICommandHandler<
  CreateWorkoutWeekCommand,
  CreateWorkoutWeekResult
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

  async execute(command: CreateWorkoutWeekCommand): Promise<CreateWorkoutWeekResult> {
    const now = this.clock.now();
    const { input } = command;

    const saved = await this.transaction.runInTransaction(async (tx) => {
      const trimmedName = input.name.trim();
      const nameTaken = await this.workoutWeeks.existsByNameCaseInsensitive(
        trimmedName,
        undefined,
        tx,
      );
      if (nameTaken) {
        throw new ConflictApplicationException(
          `Workout week "${trimmedName}" already exists.`,
          WORKOUT_ERROR_CODES.WORKOUT_WEEK_NAME_CONFLICT,
        );
      }

      const requestedDayIds = Array.from(
        new Set(
          input.days
            .filter((slot) => !slot.isRestDay && Boolean(slot.workoutDayId))
            .map((slot) => slot.workoutDayId as string),
        ),
      );
      const foundDays = await this.workoutDays.findManyByIds(requestedDayIds, tx);
      const dayById = new Map(foundDays.map((day) => [day.id, day]));

      const slots = input.days.map((slot) => {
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

      const entity = WorkoutWeekEntity.create({
        id: this.idGenerator.generateUuid(),
        name: trimmedName,
        createdByAdminId: input.actor.adminUserId,
        updatedByAdminId: input.actor.adminUserId,
        days: slots,
        createdAt: now,
        updatedAt: now,
      });

      const persisted = await this.workoutWeeks.save(entity, tx);

      await this.auditLog.record(
        {
          adminUserId: input.actor.adminUserId,
          entityType: 'WORKOUT_WEEK',
          entityId: persisted.id,
          action: 'WORKOUT_WEEK_CREATED',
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
