import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

import { type WorkoutDayEntity } from './workout-day.entity';

export interface WorkoutWeekDaySlot {
  id: string;
  dayPosition: number;
  isRestDay: boolean;
  workoutDayId: string | null;
  workoutDay: WorkoutDayEntity | null;
}

export interface WorkoutWeekProps {
  id: string;
  name: string;
  createdByAdminId: string | null;
  updatedByAdminId: string | null;
  days: WorkoutWeekDaySlot[];
  createdAt: Date;
  updatedAt: Date;
}

export class WorkoutWeekEntity {
  private constructor(public readonly props: WorkoutWeekProps) {}

  static create(input: WorkoutWeekProps): WorkoutWeekEntity {
    const trimmedName = input.name.trim();
    const sortedDays = WorkoutWeekEntity.normalizeDays(input.days);
    WorkoutWeekEntity.assertInvariants(trimmedName, sortedDays);

    return new WorkoutWeekEntity({
      ...input,
      name: trimmedName,
      days: sortedDays,
    });
  }

  static rehydrate(props: WorkoutWeekProps): WorkoutWeekEntity {
    return new WorkoutWeekEntity({
      ...props,
      days: WorkoutWeekEntity.normalizeDays(props.days),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get totalDays(): number {
    return this.props.days.length;
  }

  get totalWorkoutDays(): number {
    return this.props.days.filter((day) => !day.isRestDay).length;
  }

  get totalRestDays(): number {
    return this.props.days.filter((day) => day.isRestDay).length;
  }

  get totalExercises(): number {
    return this.props.days.reduce((sum, day) => {
      if (day.isRestDay || !day.workoutDay) return sum;
      return sum + day.workoutDay.totalExercises;
    }, 0);
  }

  get totalDurationSeconds(): number {
    return this.props.days.reduce((sum, day) => {
      if (day.isRestDay || !day.workoutDay) return sum;
      return sum + day.workoutDay.totalDurationSeconds;
    }, 0);
  }

  update(patch: {
    name?: string;
    days?: WorkoutWeekDaySlot[];
    updatedByAdminId?: string | null;
    updatedAt: Date;
  }): WorkoutWeekEntity {
    const nextName = patch.name !== undefined ? patch.name.trim() : this.props.name;
    const nextDays =
      patch.days !== undefined ? WorkoutWeekEntity.normalizeDays(patch.days) : this.props.days;

    WorkoutWeekEntity.assertInvariants(nextName, nextDays);

    return new WorkoutWeekEntity({
      ...this.props,
      name: nextName,
      days: nextDays,
      updatedByAdminId:
        patch.updatedByAdminId !== undefined ? patch.updatedByAdminId : this.props.updatedByAdminId,
      updatedAt: patch.updatedAt,
    });
  }

  private static normalizeDays(days: WorkoutWeekDaySlot[]): WorkoutWeekDaySlot[] {
    return days
      .slice()
      .sort((a, b) => a.dayPosition - b.dayPosition)
      .map((slot) => ({
        ...slot,
        workoutDayId: slot.isRestDay ? null : slot.workoutDayId,
        workoutDay: slot.isRestDay ? null : slot.workoutDay,
      }));
  }

  private static assertInvariants(name: string, days: WorkoutWeekDaySlot[]): void {
    if (!name) {
      throw new DomainValidationException('Week name is required.', [
        { field: 'name', message: 'Week name is required.' },
      ]);
    }

    if (days.length !== 7) {
      throw new DomainValidationException(
        'All 7 day positions (Day 1 through Day 7) are required.',
        [{ field: 'days', message: 'Workout week must configure exactly 7 days.' }],
      );
    }

    const seenPositions = new Set<number>();
    for (const day of days) {
      if (!Number.isInteger(day.dayPosition) || day.dayPosition < 1 || day.dayPosition > 7) {
        throw new DomainValidationException('Day position must be between 1 and 7.', [
          { field: 'days', message: `Invalid day position: ${day.dayPosition}` },
        ]);
      }
      if (seenPositions.has(day.dayPosition)) {
        throw new DomainValidationException(
          `Duplicate day position ${day.dayPosition} is not allowed.`,
          [{ field: 'days', message: `Duplicate day position: ${day.dayPosition}` }],
        );
      }
      seenPositions.add(day.dayPosition);

      if (!day.isRestDay && (!day.workoutDayId || !day.workoutDay)) {
        throw new DomainValidationException(
          `Day ${day.dayPosition} must either select a Workout Day or be marked as Rest Day.`,
          [
            {
              field: 'days',
              message: `Day ${day.dayPosition} requires a Workout Day or Rest Day.`,
            },
          ],
        );
      }
    }
  }
}
