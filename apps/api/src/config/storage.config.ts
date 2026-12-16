import { registerAs } from '@nestjs/config';

export interface StorageConfig {
  enabled: boolean;
  provider: 's3' | 'local';
  localDir: string;
  region: string | undefined;
  bucket: string | undefined;
  accessKeyId: string | undefined;
  secretAccessKey: string | undefined;
  endpoint: string | undefined;
  presignedUrlTtlSeconds: number;
}

export const storageConfig = registerAs('storage', (): StorageConfig => ({
  enabled: process.env['STORAGE_ENABLED'] === 'true' || process.env['STORAGE_ENABLED'] === '1',
  provider: process.env['STORAGE_PROVIDER'] === 'local' ? 'local' : 's3',
  localDir: process.env['STORAGE_LOCAL_DIR'] || '.storage',
  region: process.env['AWS_REGION'] || undefined,
  bucket: process.env['AWS_S3_BUCKET'] || undefined,
  accessKeyId: process.env['AWS_ACCESS_KEY_ID'] || undefined,
  secretAccessKey: process.env['AWS_SECRET_ACCESS_KEY'] || undefined,
  endpoint: process.env['STORAGE_ENDPOINT'] || undefined,
  presignedUrlTtlSeconds: Number(process.env['STORAGE_PRESIGNED_URL_TTL_SECONDS'] ?? 900),
}));
