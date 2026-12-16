import { createReadStream, promises as fs } from 'node:fs';
import * as path from 'node:path';
import { Readable } from 'node:stream';

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { DependencyUnavailableException } from '@/common/application/exceptions/dependency-unavailable.exception';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { type StorageConfig } from '@/config/storage.config';
import {
  type MediaByteRangeRequest,
  type MediaContentPort,
  type MediaStreamResult,
} from '@/modules/workout/application/ports/media-content.port';

@Injectable()
export class LocalOrS3MediaContentAdapter implements MediaContentPort {
  private readonly storageCfg: StorageConfig;
  private readonly localRootDir: string;
  private readonly s3Client: S3Client | null;

  constructor(configService: ConfigService) {
    this.storageCfg = configService.getOrThrow<StorageConfig>('storage');
    this.localRootDir = path.resolve(process.cwd(), this.storageCfg.localDir);

    if (
      this.storageCfg.enabled &&
      this.storageCfg.provider === 's3' &&
      this.storageCfg.region &&
      this.storageCfg.bucket &&
      this.storageCfg.accessKeyId &&
      this.storageCfg.secretAccessKey
    ) {
      this.s3Client = new S3Client({
        region: this.storageCfg.region,
        ...(this.storageCfg.endpoint
          ? { endpoint: this.storageCfg.endpoint, forcePathStyle: true }
          : {}),
        credentials: {
          accessKeyId: this.storageCfg.accessKeyId,
          secretAccessKey: this.storageCfg.secretAccessKey,
        },
      });
    } else {
      this.s3Client = null;
    }
  }

  getActiveProviderName(): 'LOCAL' | 'S3' {
    return this.useS3() ? 'S3' : 'LOCAL';
  }

  async putObject(params: { key: string; buffer: Buffer; contentType: string }): Promise<void> {
    if (this.useS3()) {
      const { client, bucket } = this.requireS3();
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: params.key,
          Body: params.buffer,
          ContentType: params.contentType,
        }),
      );
      return;
    }

    const filePath = this.resolveSafeLocalPath(params.key);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, params.buffer);
  }

  async deleteObject(key: string): Promise<void> {
    if (this.useS3()) {
      const { client, bucket } = this.requireS3();
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );
      return;
    }

    const filePath = this.resolveSafeLocalPath(key);
    await fs.unlink(filePath).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== 'ENOENT') throw err;
    });
  }

  async openStream(params: {
    key: string;
    contentType: string;
    totalBytes: number;
    range?: MediaByteRangeRequest;
  }): Promise<MediaStreamResult> {
    if (this.useS3()) {
      const { client, bucket } = this.requireS3();
      const rangeHeader = params.range
        ? `bytes=${params.range.start}-${params.range.end}`
        : undefined;
      const result = await client.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: params.key,
          ...(rangeHeader ? { Range: rangeHeader } : {}),
        }),
      );

      if (!result.Body) {
        throw new DependencyUnavailableException(
          'Media object stream returned empty body.',
          WORKOUT_ERROR_CODES.STORAGE_UNAVAILABLE,
        );
      }

      const readable =
        result.Body instanceof Readable
          ? result.Body
          : Readable.fromWeb(result.Body.transformToWebStream() as never);

      return {
        stream: readable,
        totalBytes: params.totalBytes,
        contentType: params.contentType,
        startByte: params.range?.start,
        endByte: params.range?.end,
        isPartial: Boolean(params.range),
      };
    }

    const filePath = this.resolveSafeLocalPath(params.key);
    const stat = await fs.stat(filePath);
    const totalBytes = stat.size;

    if (params.range) {
      const start = Math.max(0, params.range.start);
      const end = Math.min(totalBytes - 1, params.range.end);
      return {
        stream: createReadStream(filePath, { start, end }),
        totalBytes,
        contentType: params.contentType,
        startByte: start,
        endByte: end,
        isPartial: true,
      };
    }

    return {
      stream: createReadStream(filePath),
      totalBytes,
      contentType: params.contentType,
      isPartial: false,
    };
  }

  private useS3(): boolean {
    return this.storageCfg.enabled && this.storageCfg.provider === 's3';
  }

  private requireS3(): { client: S3Client; bucket: string } {
    if (!this.s3Client || !this.storageCfg.bucket) {
      throw new DependencyUnavailableException(
        'S3 storage is enabled but missing required configuration.',
        WORKOUT_ERROR_CODES.STORAGE_UNAVAILABLE,
      );
    }
    return { client: this.s3Client, bucket: this.storageCfg.bucket };
  }

  private resolveSafeLocalPath(key: string): string {
    if (!key || key.startsWith('/') || key.startsWith('\\') || key.includes('\0')) {
      throw new DomainValidationException('Invalid storage key.');
    }
    const normalizedSegments = key.split('/').filter(Boolean);
    if (normalizedSegments.some((segment) => segment === '.' || segment === '..')) {
      throw new DomainValidationException('Invalid storage path traversal.');
    }
    const resolved = path.resolve(this.localRootDir, ...normalizedSegments);
    const relative = path.relative(this.localRootDir, resolved);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new DomainValidationException('Storage path escapes sandbox directory.');
    }
    return resolved;
  }
}
