export interface UploadObjectInput {
  key: string;
  body: Buffer;
  contentType: string;
  maxSizeBytes?: number;
  metadata?: Record<string, string>;
}

export interface PresignedUploadInput {
  key: string;
  contentType: string;
  maxSizeBytes?: number;
  expiresInSeconds?: number;
}

export interface PresignedDownloadInput {
  key: string;
  expiresInSeconds?: number;
}

export interface StoragePort {
  uploadObject(input: UploadObjectInput): Promise<{ key: string }>;
  deleteObject(key: string): Promise<void>;
  getPresignedUploadUrl(
    input: PresignedUploadInput,
  ): Promise<{ url: string; key: string; expiresInSeconds: number }>;
  getPresignedDownloadUrl(
    input: PresignedDownloadInput,
  ): Promise<{ url: string; expiresInSeconds: number }>;
}
