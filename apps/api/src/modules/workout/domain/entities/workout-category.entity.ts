import { MasterDataStatus } from '../enums/workout.enums';

export interface WorkoutCategoryProps {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  status: MasterDataStatus;
  archivedAt: Date | null;
  exerciseCount: number;
  packageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export class WorkoutCategoryEntity {
  private constructor(public readonly props: WorkoutCategoryProps) {}

  static create(
    input: Omit<WorkoutCategoryProps, 'archivedAt' | 'exerciseCount' | 'packageCount'> & {
      archivedAt?: Date | null;
    },
  ): WorkoutCategoryEntity {
    return new WorkoutCategoryEntity({
      ...input,
      archivedAt: input.archivedAt ?? null,
      exerciseCount: 0,
      packageCount: 0,
    });
  }

  static rehydrate(props: WorkoutCategoryProps): WorkoutCategoryEntity {
    return new WorkoutCategoryEntity(props);
  }

  get id(): string {
    return this.props.id;
  }

  get isReferenced(): boolean {
    return this.props.exerciseCount > 0 || this.props.packageCount > 0;
  }

  update(patch: {
    name?: string;
    slug?: string;
    description?: string | null;
    displayOrder?: number;
    status?: MasterDataStatus;
    updatedAt: Date;
  }): WorkoutCategoryEntity {
    const nextStatus = patch.status ?? this.props.status;
    return new WorkoutCategoryEntity({
      ...this.props,
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      ...(patch.displayOrder !== undefined ? { displayOrder: patch.displayOrder } : {}),
      status: nextStatus,
      archivedAt: nextStatus === MasterDataStatus.ARCHIVED ? this.props.archivedAt : null,
      updatedAt: patch.updatedAt,
    });
  }

  archive(now: Date): WorkoutCategoryEntity {
    return new WorkoutCategoryEntity({
      ...this.props,
      status: MasterDataStatus.ARCHIVED,
      archivedAt: now,
      updatedAt: now,
    });
  }

  restore(now: Date): WorkoutCategoryEntity {
    return new WorkoutCategoryEntity({
      ...this.props,
      status: MasterDataStatus.ACTIVE,
      archivedAt: null,
      updatedAt: now,
    });
  }
}
