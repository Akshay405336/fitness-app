import { randomBytes, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';

@Injectable()
export class SecureTokenGeneratorService implements IdGeneratorPort {
  generateUuid(): string {
    return randomUUID();
  }

  generateSecureToken(byteLength = 32): string {
    if (!Number.isInteger(byteLength) || byteLength < 16) {
      throw new Error('byteLength must be an integer >= 16.');
    }
    return randomBytes(byteLength).toString('base64url');
  }
}
