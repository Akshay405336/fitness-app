import { type MediaAssetPurpose } from '@/modules/workout/domain/enums/workout.enums';

import { type AuditActorContext } from '../../../services/master-data-helpers';

export class UploadMediaCommand {
  constructor(
    public readonly input: {
      buffer: Buffer;
      declaredMimeType: string;
      originalFileName: string;
      purpose: MediaAssetPurpose;
      width?: number;
      height?: number;
      durationSeconds?: number;
      actor: AuditActorContext;
    },
  ) {}
}
