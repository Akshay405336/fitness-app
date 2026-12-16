'use client';

import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
  type MediaAssetDto,
  type MediaAssetPurposeDto,
} from '@fitness/contracts';
import { FileVideo, ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { getApiErrorMessage } from '@/lib/api/api-error';

import { uploadWorkoutMedia } from '../api/workout-exercises.api';

interface MediaUploadControlProps {
  label: string;
  description?: string;
  acceptKind: 'IMAGE' | 'VIDEO';
  purpose: MediaAssetPurposeDto;
  value: MediaAssetDto | null;
  onChange: (media: MediaAssetDto | null) => void;
  disabled?: boolean;
}

export function MediaUploadControl({
  label,
  description,
  acceptKind,
  purpose,
  value,
  onChange,
  disabled = false,
}: MediaUploadControlProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const allowedTypes: readonly string[] =
    acceptKind === 'IMAGE' ? ALLOWED_IMAGE_MIME_TYPES : ALLOWED_VIDEO_MIME_TYPES;
  const maxBytes = acceptKind === 'IMAGE' ? MAX_IMAGE_UPLOAD_BYTES : MAX_VIDEO_UPLOAD_BYTES;
  const maxMbLabel = acceptKind === 'IMAGE' ? '5 MB' : '100 MB';

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!allowedTypes.includes(file.type)) {
      toast.error(
        `Unsupported file format (${file.type || 'unknown'}). Allowed: ${allowedTypes.join(', ')}`,
      );
      return;
    }

    if (file.size > maxBytes) {
      toast.error(`File exceeds the ${maxMbLabel} size limit.`);
      return;
    }

    setIsUploading(true);
    try {
      const uploaded = await uploadWorkoutMedia({ file, purpose });
      onChange(uploaded);
      toast.success(`${acceptKind === 'IMAGE' ? 'Image' : 'Video'} uploaded.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="space-y-0.5">
        <Label>{label}</Label>
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={allowedTypes.join(',')}
        className="hidden"
        disabled={disabled || isUploading}
        onChange={handleFileChange}
      />

      {value ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {acceptKind === 'IMAGE' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value.accessUrl}
              alt={value.originalFileName}
              className="h-44 w-full object-cover"
            />
          ) : (
            <video src={value.accessUrl} controls className="h-48 w-full bg-black object-contain" />
          )}

          <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground">
                {value.originalFileName}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {(value.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB · {value.mimeType}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled || isUploading}
                onClick={() => inputRef.current?.click()}
              >
                Replace
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                disabled={disabled || isUploading}
                aria-label={`Remove ${label}`}
                onClick={() => onChange(null)}
              >
                <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || isUploading}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 px-4 py-6 text-center transition-colors hover:border-primary/50 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
          ) : acceptKind === 'IMAGE' ? (
            <ImageIcon className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          ) : (
            <FileVideo className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          )}
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-foreground">
              {isUploading
                ? 'Uploading media...'
                : `Upload ${acceptKind === 'IMAGE' ? 'Image' : 'Video'}`}
            </p>
            <p className="text-xs text-muted-foreground">
              Max {maxMbLabel} ·{' '}
              {acceptKind === 'IMAGE' ? 'JPEG, PNG, WebP, GIF' : 'MP4, WebM, MOV'}
            </p>
          </div>
          {!isUploading ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Choose File
            </span>
          ) : null}
        </button>
      )}
    </div>
  );
}
