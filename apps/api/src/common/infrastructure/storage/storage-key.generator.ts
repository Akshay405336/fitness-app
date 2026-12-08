import { randomUUID } from 'node:crypto';
import * as path from 'node:path';

import { Injectable } from '@nestjs/common';

@Injectable()
export class StorageKeyGenerator {
  generate(prefix: string, originalFileName: string): string {
    const cleanPrefix = prefix.replace(/^\/+|\/+$/g, '').replace(/\.\./g, '');
    const ext = path
      .extname(originalFileName)
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, '');
    const dateSegment = new Date().toISOString().slice(0, 10);
    return `${cleanPrefix}/${dateSegment}/${randomUUID()}${ext}`;
  }
}
