import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
  WORKOUT_ERROR_CODES,
} from '@fitness/contracts';

import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

import { MediaAssetKind, MediaAssetPurpose } from '../enums/workout.enums';

export interface ValidatedMediaFileMetadata {
  mediaKind: MediaAssetKind;
  mimeType: string;
  extension: string;
  fileSizeBytes: number;
}

const IMAGE_PURPOSE_SET = new Set<MediaAssetPurpose>([
  MediaAssetPurpose.EXERCISE_THUMBNAIL,
  MediaAssetPurpose.PACKAGE_COVER,
  MediaAssetPurpose.PACKAGE_BANNER,
]);

function matchesMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;

  switch (mimeType) {
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case 'image/webp':
      return (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/gif': {
      const header = buffer.subarray(0, 6).toString('ascii');
      return header === 'GIF87a' || header === 'GIF89a';
    }
    case 'video/mp4':
    case 'video/quicktime':
      return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
    case 'video/webm':
      return buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3;
    default:
      return false;
  }
}

function extensionForMime(mimeType: string): string {
  switch (mimeType) {
    case 'image/jpeg':
      return '.jpg';
    case 'image/png':
      return '.png';
    case 'image/webp':
      return '.webp';
    case 'image/gif':
      return '.gif';
    case 'video/mp4':
      return '.mp4';
    case 'video/webm':
      return '.webm';
    case 'video/quicktime':
      return '.mov';
    default:
      return '';
  }
}

export function validateUploadedMediaFile(params: {
  buffer: Buffer;
  declaredMimeType: string;
  originalFileName: string;
  purpose: MediaAssetPurpose;
}): ValidatedMediaFileMetadata {
  const mime = params.declaredMimeType.trim().toLowerCase();
  const isImage = (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime);
  const isVideo = (ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(mime);

  if (!isImage && !isVideo) {
    throw new DomainValidationException(
      `Unsupported file type "${mime}". Allowed images: JPEG, PNG, WebP, GIF. Allowed videos: MP4, WebM, MOV.`,
      [
        {
          field: 'file',
          message: 'Unsupported file type.',
          code: WORKOUT_ERROR_CODES.MEDIA_UNSUPPORTED_TYPE,
        },
      ],
    );
  }

  if (IMAGE_PURPOSE_SET.has(params.purpose) && !isImage) {
    throw new DomainValidationException(
      'Image purpose requires a valid JPEG, PNG, WebP, or GIF image.',
      [
        {
          field: 'file',
          message: 'Image required for this purpose.',
          code: WORKOUT_ERROR_CODES.MEDIA_UNSUPPORTED_TYPE,
        },
      ],
    );
  }

  if (params.purpose === MediaAssetPurpose.EXERCISE_VIDEO && !isVideo) {
    throw new DomainValidationException(
      'Exercise video upload requires MP4, WebM, or MOV video format.',
      [
        {
          field: 'file',
          message: 'Video required for this purpose.',
          code: WORKOUT_ERROR_CODES.MEDIA_UNSUPPORTED_TYPE,
        },
      ],
    );
  }

  const size = params.buffer.byteLength;
  if (size <= 0) {
    throw new DomainValidationException('Uploaded file cannot be empty.', [
      { field: 'file', message: 'File is empty.', code: WORKOUT_ERROR_CODES.MEDIA_INVALID_FILE },
    ]);
  }

  if (isImage && size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new DomainValidationException('Image file exceeds the maximum allowed size of 5 MB.', [
      {
        field: 'file',
        message: 'Image exceeds 5 MB limit.',
        code: WORKOUT_ERROR_CODES.MEDIA_FILE_TOO_LARGE,
      },
    ]);
  }

  if (isVideo && size > MAX_VIDEO_UPLOAD_BYTES) {
    throw new DomainValidationException('Video file exceeds the maximum allowed size of 100 MB.', [
      {
        field: 'file',
        message: 'Video exceeds 100 MB limit.',
        code: WORKOUT_ERROR_CODES.MEDIA_FILE_TOO_LARGE,
      },
    ]);
  }

  if (!matchesMagicBytes(params.buffer, mime)) {
    throw new DomainValidationException(
      'Uploaded file signature does not match its declared MIME type.',
      [
        {
          field: 'file',
          message: 'File contents do not match MIME type.',
          code: WORKOUT_ERROR_CODES.MEDIA_INVALID_FILE,
        },
      ],
    );
  }

  return {
    mediaKind: isImage ? MediaAssetKind.IMAGE : MediaAssetKind.VIDEO,
    mimeType: mime,
    extension: extensionForMime(mime),
    fileSizeBytes: size,
  };
}
