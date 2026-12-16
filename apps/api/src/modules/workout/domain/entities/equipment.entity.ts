import { MasterDataStatus } from '../enums/workout.enums';

export interface EquipmentProps {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  status: MasterDataStatus;
  archivedAt: Date | null;
  exerciseCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export class EquipmentEntity {
  private constructor(public readonly props: EquipmentProps) {}

  static create(
    input: Omit<EquipmentProps, 'archivedAt' | 'exerciseCount'> & { archivedAt?: Date | null },
  ): EquipmentEntity {
    return new EquipmentEntity({
      ...input,
      archivedAt: input.archivedAt ?? null,
      exerciseCount: 0,
    });
  }

  static rehydrate(props: EquipmentProps): EquipmentEntity {
    return new EquipmentEntity(props);
  }

  get id(): string {
    return this.props.id;
  }

  get isReferenced(): boolean {
    return this.props.exerciseCount > 0;
  }

  update(patch: {
    name?: string;
    slug?: string;
    description?: string | null;
    displayOrder?: number;
    status?: MasterDataStatus;
    updatedAt: Date;
  }): EquipmentEntity {
    const nextStatus = patch.status ?? this.props.status;
    return new EquipmentEntity({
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

  archive(now: Date): EquipmentEntity {
    return new EquipmentEntity({
      ...this.props,
      status: MasterDataStatus.ARCHIVED,
      archivedAt: now,
      updatedAt: now,
    });
  }

  restore(now: Date): EquipmentEntity {
    return new EquipmentEntity({
      ...this.props,
      status: MasterDataStatus.ACTIVE,
      archivedAt: null,
      updatedAt: now,
    });
  }
}
