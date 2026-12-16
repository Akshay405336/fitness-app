import { BodyRegion, MasterDataStatus } from '../enums/workout.enums';

export interface MuscleGroupProps {
  id: string;
  name: string;
  slug: string;
  bodyRegion: BodyRegion;
  description: string | null;
  displayOrder: number;
  status: MasterDataStatus;
  archivedAt: Date | null;
  exerciseCount: number;
  packageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export class MuscleGroupEntity {
  private constructor(public readonly props: MuscleGroupProps) {}

  static create(
    input: Omit<MuscleGroupProps, 'archivedAt' | 'exerciseCount' | 'packageCount'> & {
      archivedAt?: Date | null;
    },
  ): MuscleGroupEntity {
    return new MuscleGroupEntity({
      ...input,
      archivedAt: input.archivedAt ?? null,
      exerciseCount: 0,
      packageCount: 0,
    });
  }

  static rehydrate(props: MuscleGroupProps): MuscleGroupEntity {
    return new MuscleGroupEntity(props);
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
    bodyRegion?: BodyRegion;
    description?: string | null;
    displayOrder?: number;
    status?: MasterDataStatus;
    updatedAt: Date;
  }): MuscleGroupEntity {
    const nextStatus = patch.status ?? this.props.status;
    return new MuscleGroupEntity({
      ...this.props,
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
      ...(patch.bodyRegion !== undefined ? { bodyRegion: patch.bodyRegion } : {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      ...(patch.displayOrder !== undefined ? { displayOrder: patch.displayOrder } : {}),
      status: nextStatus,
      archivedAt: nextStatus === MasterDataStatus.ARCHIVED ? this.props.archivedAt : null,
      updatedAt: patch.updatedAt,
    });
  }

  archive(now: Date): MuscleGroupEntity {
    return new MuscleGroupEntity({
      ...this.props,
      status: MasterDataStatus.ARCHIVED,
      archivedAt: now,
      updatedAt: now,
    });
  }

  restore(now: Date): MuscleGroupEntity {
    return new MuscleGroupEntity({
      ...this.props,
      status: MasterDataStatus.ACTIVE,
      archivedAt: null,
      updatedAt: now,
    });
  }
}
