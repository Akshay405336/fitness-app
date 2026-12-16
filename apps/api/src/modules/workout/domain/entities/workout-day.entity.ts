import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

import { type ExerciseEntity } from './exercise.entity';

export interface WorkoutDayExerciseItem {
  id: string;
  exerciseId: string;
  sortOrder: number;
  exercise: ExerciseEntity;
}

export interface WorkoutDayProps {
  id: string;
  name: string;
  createdByAdminId: string | null;
  updatedByAdminId: string | null;
  exercises: WorkoutDayExerciseItem[];
  createdAt: Date;
  updatedAt: Date;
}

export class WorkoutDayEntity {
  private constructor(public readonly props: WorkoutDayProps) {}

  static create(input: WorkoutDayProps): WorkoutDayEntity {
    const trimmedName = input.name.trim();
    const normalizedExercises = WorkoutDayEntity.normalizeExercises(input.exercises);
    WorkoutDayEntity.assertInvariants(trimmedName, normalizedExercises);

    return new WorkoutDayEntity({
      ...input,
      name: trimmedName,
      exercises: normalizedExercises,
    });
  }

  static rehydrate(props: WorkoutDayProps): WorkoutDayEntity {
    return new WorkoutDayEntity({
      ...props,
      exercises: props.exercises.slice().sort((a, b) => a.sortOrder - b.sortOrder),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get totalExercises(): number {
    return this.props.exercises.length;
  }

  get totalDurationSeconds(): number {
    return this.props.exercises.reduce(
      (sum, item) => sum + Math.max(0, item.exercise.props.defaultDurationSeconds ?? 0),
      0,
    );
  }

  update(patch: {
    name?: string;
    exercises?: WorkoutDayExerciseItem[];
    updatedByAdminId?: string | null;
    updatedAt: Date;
  }): WorkoutDayEntity {
    const nextName = patch.name !== undefined ? patch.name.trim() : this.props.name;
    const nextExercises =
      patch.exercises !== undefined
        ? WorkoutDayEntity.normalizeExercises(patch.exercises)
        : this.props.exercises;

    WorkoutDayEntity.assertInvariants(nextName, nextExercises);

    return new WorkoutDayEntity({
      ...this.props,
      name: nextName,
      exercises: nextExercises,
      updatedByAdminId:
        patch.updatedByAdminId !== undefined ? patch.updatedByAdminId : this.props.updatedByAdminId,
      updatedAt: patch.updatedAt,
    });
  }

  private static normalizeExercises(items: WorkoutDayExerciseItem[]): WorkoutDayExerciseItem[] {
    return items.map((item, idx) => ({
      ...item,
      sortOrder: idx + 1,
    }));
  }

  private static assertInvariants(name: string, _exercises: WorkoutDayExerciseItem[]): void {
    if (!name) {
      throw new DomainValidationException('Day name is required.', [
        { field: 'name', message: 'Day name is required.' },
      ]);
    }
  }
}
