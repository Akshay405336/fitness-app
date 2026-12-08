import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

import { type PasswordHasherPort } from '@/common/application/ports/password-hasher.port';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

@Injectable()
export class Argon2PasswordHasherService implements PasswordHasherPort {
  async hash(plainText: string): Promise<string> {
    if (!plainText || plainText.length === 0) {
      throw new DomainValidationException('Password value cannot be empty.');
    }

    return argon2.hash(plainText, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
  }

  async verify(plainText: string, hash: string): Promise<boolean> {
    if (!plainText || !hash) {
      return false;
    }

    try {
      return await argon2.verify(hash, plainText);
    } catch {
      return false;
    }
  }
}
