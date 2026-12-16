import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

import { type MediaAssetEntity } from './media-asset.entity';
import { type WorkoutWeekEntity } from './workout-week.entity';

export interface WorkoutPackageWeekOccurrence {
  id: string;
  sortOrder: number;
  workoutWeekId: string;
  workoutWeek: WorkoutWeekEntity;
}

export interface WorkoutPackageProps {
  id: string;
  packageCode: string;
  slug: string;
  name: string;
  description: string | null;
  coverMediaId: string | null;
  coverMedia: MediaAssetEntity | null;
  weekItems: WorkoutPackageWeekOccurrence[];
  createdByAdminId: string | null;
  updatedByAdminId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class WorkoutPackageEntity {
  private constructor(public readonly props: WorkoutPackageProps) {}

  static create(input: WorkoutPackageProps): WorkoutPackageEntity {
    const trimmedName = input.name.trim();
    const normalizedWeeks = WorkoutPackageEntity.normalizeWeeks(input.weekItems);
    WorkoutPackageEntity.assertInvariants(trimmedName);

    return new WorkoutPackageEntity({
      ...input,
      name: trimmedName,
      description: input.description?.trim() || null,
      weekItems: normalizedWeeks,
    });
  }

  static rehydrate(props: WorkoutPackageProps): WorkoutPackageEntity {
    return new WorkoutPackageEntity({
      ...props,
      weekItems: props.weekItems.slice().sort((a, b) => a.sortOrder - b.sortOrder),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get totalWeeks(): number {
    return this.props.weekItems.length;
  }

  get totalDays(): number {
    return this.props.weekItems.reduce((sum, item) => sum + item.workoutWeek.totalDays, 0);
  }

  get totalWorkoutDays(): number {
    return this.props.weekItems.reduce((sum, item) => sum + item.workoutWeek.totalWorkoutDays, 0);
  }

  get totalRestDays(): number {
    return this.props.weekItems.reduce((sum, item) => sum + item.workoutWeek.totalRestDays, 0);
  }

  get totalExercises(): number {
    return this.props.weekItems.reduce((sum, item) => sum + item.workoutWeek.totalExercises, 0);
  }

  get totalDurationSeconds(): number {
    return this.props.weekItems.reduce(
      (sum, item) => sum + item.workoutWeek.totalDurationSeconds,
      0,
    );
  }

  update(patch: {
    name?: string;
    description?: string | null;
    coverMediaId?: string | null;
    coverMedia?: MediaAssetEntity | null;
    weekItems?: WorkoutPackageWeekOccurrence[];
    updatedByAdminId?: string | null;
    updatedAt: Date;
  }): WorkoutPackageEntity {
    const nextName = patch.name !== undefined ? patch.name.trim() : this.props.name;
    const nextWeeks =
      patch.weekItems !== undefined
        ? WorkoutPackageEntity.normalizeWeeks(patch.weekItems)
        : this.props.weekItems;

    WorkoutPackageEntity.assertInvariants(nextName);

    return new WorkoutPackageEntity({
      ...this.props,
      name: nextName,
      description:
        patch.description !== undefined
          ? patch.description?.trim() || null
          : this.props.description,
      coverMediaId: patch.coverMediaId !== undefined ? patch.coverMediaId : this.props.coverMediaId,
      coverMedia: patch.coverMedia !== undefined ? patch.coverMedia : this.props.coverMedia,
      weekItems: nextWeeks,
      updatedByAdminId:
        patch.updatedByAdminId !== undefined ? patch.updatedByAdminId : this.props.updatedByAdminId,
      updatedAt: patch.updatedAt,
    });
  }

  private static normalizeWeeks(
    items: WorkoutPackageWeekOccurrence[],
  ): WorkoutPackageWeekOccurrence[] {
    return items.map((item, idx) => ({
      ...item,
      sortOrder: idx + 1,
    }));
  }

  private static assertInvariants(name: string): void {
    if (!name) {
      throw new DomainValidationException('Package name is required.', [
        { field: 'name', message: 'Package name is required.' },
      ]);
    }
  }
}
