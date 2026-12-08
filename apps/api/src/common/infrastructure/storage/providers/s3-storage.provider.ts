import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { DependencyUnavailableException } from '@/common/application/exceptions/dependency-unavailable.exception';
import {
  type PresignedDownloadInput,
  type PresignedUploadInput,
  type StoragePort,
  type UploadObjectInput,
} from '@/common/application/ports/storage.port';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { type StorageConfig } from '@/config/storage.config';

import { ALLOWED_UPLOAD_CONTENT_TYPES, DEFAULT_MAX_UPLOAD_BYTES } from '../storage.types';

@Injectable()
export class S3StorageProvider implements StoragePort {
  private readonly config: StorageConfig;
  private readonly client: S3Client | null;

  constructor(configService: ConfigService) {
    this.config = configService.getOrThrow<StorageConfig>('storage');

    if (
      this.config.enabled &&
      this.config.region &&
      this.config.accessKeyId &&
      this.config.secretAccessKey
    ) {
      this.client = new S3Client({
        region: this.config.region,
        ...(this.config.endpoint ? { endpoint: this.config.endpoint, forcePathStyle: true } : {}),
        credentials: {
          accessKeyId: this.config.accessKeyId,
          secretAccessKey: this.config.secretAccessKey,
        },
      });
    } else {
      this.client = null;
    }
  }

  async uploadObject(input: UploadObjectInput): Promise<{ key: string }> {
    const { client, bucket } = this.requireClient();
    this.validateConstraints(input.contentType, input.body.byteLength, input.maxSizeBytes);

    // Objects remain private by default (no public-read ACL).
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
        Metadata: input.metadata,
      }),
    );

    return { key: input.key };
  }

  async deleteObject(key: string): Promise<void> {
    const { client, bucket } = this.requireClient();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
  }

  async getPresignedUploadUrl(
    input: PresignedUploadInput,
  ): Promise<{ url: string; key: string; expiresInSeconds: number }> {
    const { client, bucket } = this.requireClient();
    this.validateContentType(input.contentType);

    const expiresInSeconds = input.expiresInSeconds ?? this.config.presignedUrlTtlSeconds;
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: input.key,
      ContentType: input.contentType,
    });

    const url = await getSignedUrl(client, command, { expiresIn: expiresInSeconds });
    return { url, key: input.key, expiresInSeconds };
  }

  async getPresignedDownloadUrl(
    input: PresignedDownloadInput,
  ): Promise<{ url: string; expiresInSeconds: number }> {
    const { client, bucket } = this.requireClient();
    const expiresInSeconds = input.expiresInSeconds ?? this.config.presignedUrlTtlSeconds;
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: input.key,
    });

    const url = await getSignedUrl(client, command, { expiresIn: expiresInSeconds });
    return { url, expiresInSeconds };
  }

  private validateConstraints(
    contentType: string,
    byteLength: number,
    maxSizeBytes = DEFAULT_MAX_UPLOAD_BYTES,
  ): void {
    this.validateContentType(contentType);
    if (byteLength <= 0 || byteLength > maxSizeBytes) {
      throw new DomainValidationException(
        `File size must be between 1 byte and ${maxSizeBytes} bytes.`,
      );
    }
  }

  private validateContentType(contentType: string): void {
    if (!(ALLOWED_UPLOAD_CONTENT_TYPES as readonly string[]).includes(contentType)) {
      throw new DomainValidationException(`Unsupported content type '${contentType}'.`);
    }
  }

  private requireClient(): { client: S3Client; bucket: string } {
    if (!this.config.enabled || !this.client || !this.config.bucket) {
      throw new DependencyUnavailableException(
        'Object storage is disabled. Set STORAGE_ENABLED=true and configure AWS S3 credentials.',
      );
    }
    return { client: this.client, bucket: this.config.bucket };
  }
}
