import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { DependencyUnavailableException } from '@/common/application/exceptions/dependency-unavailable.exception';
import { type EncryptionPort } from '@/common/application/ports/encryption.port';
import { type SecurityConfig } from '@/config/security.config';

const ENCRYPTION_VERSION = 'v1';
const ALGORITHM = 'aes-256-gcm';
const IV_BYTE_LENGTH = 12;

@Injectable()
export class EncryptionService implements EncryptionPort {
  private readonly enabled: boolean;
  private readonly key: Buffer | null;

  constructor(@Inject(ConfigService) configService: ConfigService) {
    const config = configService.getOrThrow<SecurityConfig>('security');
    this.enabled = config.encryptionEnabled;

    if (this.enabled) {
      if (!config.encryptionKey || !/^[0-9a-fA-F]{64}$/.test(config.encryptionKey)) {
        throw new Error('ENCRYPTION_KEY must be a valid 64-character hex string.');
      }
      this.key = Buffer.from(config.encryptionKey, 'hex');
    } else {
      this.key = null;
    }
  }

  encrypt(plainText: string): string {
    const key = this.requireKey();
    const iv = randomBytes(IV_BYTE_LENGTH);
    const cipher = createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return `${ENCRYPTION_VERSION}:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  decrypt(cipherPayload: string): string {
    const key = this.requireKey();
    const parts = cipherPayload.split(':');
    if (parts.length !== 4 || parts[0] !== ENCRYPTION_VERSION) {
      throw new Error('Invalid encrypted payload format.');
    }

    const [, ivHex, authTagHex, cipherTextHex] = parts;
    if (!ivHex || !authTagHex || !cipherTextHex) {
      throw new Error('Malformed encrypted payload components.');
    }

    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const cipherText = Buffer.from(cipherTextHex, 'hex');

    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(cipherText), decipher.final()]);
    return decrypted.toString('utf8');
  }

  private requireKey(): Buffer {
    if (!this.enabled || !this.key) {
      throw new DependencyUnavailableException(
        'Symmetric encryption is disabled. Set ENCRYPTION_ENABLED=true and configure ENCRYPTION_KEY.',
      );
    }
    return this.key;
  }
}
