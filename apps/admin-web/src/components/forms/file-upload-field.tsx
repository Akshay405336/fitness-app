'use client';

import { FileIcon, Upload, X } from 'lucide-react';
import { type ChangeEvent, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';

import { FormField } from './form-field';

interface FileUploadFieldProps {
  label: string;
  accept?: string;
  maxSizeBytes?: number;
  description?: string;
  onFileSelect?: (file: File | null) => void;
}

/**
 * Local file selection and preview foundation.
 * Remote upload integration will connect to module-specific presigned upload APIs in Phase 2+.
 */
export function FileUploadField({
  label,
  accept = 'image/*',
  maxSizeBytes = 5 * 1024 * 1024,
  description,
  onFileSelect,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | undefined>();

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      return;
    }

    if (file.size > maxSizeBytes) {
      setError(
        `File exceeds maximum allowed size of ${Math.round(maxSizeBytes / (1024 * 1024))} MB.`,
      );
      return;
    }

    setError(undefined);
    setSelectedFile(file);
    onFileSelect?.(file);
  }

  function clearFile() {
    setSelectedFile(null);
    setError(undefined);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    onFileSelect?.(null);
  }

  return (
    <FormField label={label} description={description} error={error}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="hidden"
      />
      {selectedFile ? (
        <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2">
          <div className="flex items-center gap-2 overflow-hidden">
            <FileIcon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate text-xs font-medium text-foreground">
              {selectedFile.name}
            </span>
          </div>
          <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={clearFile}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          className="w-full justify-center gap-2 border-dashed"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>Choose file for local preview</span>
        </Button>
      )}
    </FormField>
  );
}
