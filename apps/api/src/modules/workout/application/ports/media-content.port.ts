import { type Readable } from 'node:stream';

export const MEDIA_CONTENT_PORT = Symbol('MEDIA_CONTENT_PORT');

export interface MediaByteRangeRequest {
  start: number;
  end: number;
}

export interface MediaStreamResult {
  stream: Readable;
  totalBytes: number;
  contentType: string;
  startByte?: number;
  endByte?: number;
  isPartial: boolean;
}

export interface MediaContentPort {
  getActiveProviderName(): 'LOCAL' | 'S3';
  putObject(params: { key: string; buffer: Buffer; contentType: string }): Promise<void>;
  deleteObject(key: string): Promise<void>;
  openStream(params: {
    key: string;
    contentType: string;
    totalBytes: number;
    range?: MediaByteRangeRequest;
  }): Promise<MediaStreamResult>;
}
