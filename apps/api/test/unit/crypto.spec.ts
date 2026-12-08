import { ConfigService } from '@nestjs/config';

import { Argon2PasswordHasherService } from '@/common/infrastructure/crypto/argon2-password-hasher.service';
import { constantTimeEquals } from '@/common/infrastructure/crypto/constant-time-comparison';
import { EncryptionService } from '@/common/infrastructure/crypto/encryption.service';
import { SecureTokenGeneratorService } from '@/common/infrastructure/crypto/secure-token-generator.service';

describe('Cryptographic infrastructure', () => {
  it('hashes and verifies passwords with Argon2id', async () => {
    const hasher = new Argon2PasswordHasherService();
    const hash = await hasher.hash('Str0ng!Passw0rd');

    expect(hash.startsWith('$argon2id$')).toBe(true);
    await expect(hasher.verify('Str0ng!Passw0rd', hash)).resolves.toBe(true);
    await expect(hasher.verify('wrong-password', hash)).resolves.toBe(false);
  });

  it('encrypts and decrypts payloads using AES-256-GCM when enabled', () => {
    const configService = {
      getOrThrow: () => ({
        encryptionEnabled: true,
        encryptionKey: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      }),
    } as unknown as ConfigService;

    const service = new EncryptionService(configService);
    const cipher1 = service.encrypt('sensitive-secret');
    const cipher2 = service.encrypt('sensitive-secret');

    expect(cipher1).not.toEqual(cipher2);
    expect(service.decrypt(cipher1)).toBe('sensitive-secret');
    expect(service.decrypt(cipher2)).toBe('sensitive-secret');
  });

  it('fails explicitly when encryption is disabled', () => {
    const configService = {
      getOrThrow: () => ({
        encryptionEnabled: false,
        encryptionKey: undefined,
      }),
    } as unknown as ConfigService;

    const service = new EncryptionService(configService);
    expect(() => service.encrypt('data')).toThrow(/disabled/i);
  });

  it('performs constant-time comparison and generates secure tokens', () => {
    expect(constantTimeEquals('token-abc', 'token-abc')).toBe(true);
    expect(constantTimeEquals('token-abc', 'token-xyz')).toBe(false);
    expect(constantTimeEquals('short', 'much-longer-value')).toBe(false);

    const generator = new SecureTokenGeneratorService();
    expect(generator.generateUuid()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(generator.generateSecureToken(32).length).toBeGreaterThanOrEqual(40);
  });
});
