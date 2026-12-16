import { type MediaAssetKind, type MediaAssetPurpose } from '../enums/workout.enums';

export interface MediaAssetProps {
  id: string;
  storageKey: string;
  provider: string;
  mediaKind: MediaAssetKind;
  purpose: MediaAssetPurpose;
  originalFileName: string;
  mimeType: string;
  fileSizeBytes: number;
  checksumSha256: string | null;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  uploadedByAdminId: string | null;
  referenceCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export class MediaAssetEntity {
  private constructor(public readonly props: MediaAssetProps) {}

  static create(
    input: Omit<MediaAssetProps, 'referenceCount'> & { referenceCount?: number },
  ): MediaAssetEntity {
    return new MediaAssetEntity({
      ...input,
      referenceCount: input.referenceCount ?? 0,
    });
  }

  static rehydrate(props: MediaAssetProps): MediaAssetEntity {
    return new MediaAssetEntity(props);
  }

  get id(): string {
    return this.props.id;
  }

  get isReferenced(): boolean {
    return this.props.referenceCount > 0;
  }
}
