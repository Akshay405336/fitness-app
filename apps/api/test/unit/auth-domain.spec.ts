import { AdminAuthSessionEntity } from '@/modules/auth/domain/entities/admin-auth-session.entity';
import { AdminUserEntity } from '@/modules/auth/domain/entities/admin-user.entity';
import {
  AdminProvisioningSource,
  AdminRole,
  AdminStatus,
  SessionRevocationReason,
} from '@/modules/auth/domain/enums/admin-auth.enums';
import { EmailVo } from '@/modules/auth/domain/value-objects/email.vo';
import { PasswordHashVo } from '@/modules/auth/domain/value-objects/password-hash.vo';
import { TokenFingerprintVo } from '@/modules/auth/domain/value-objects/token-fingerprint.vo';

const SAMPLE_HASH =
  '$argon2id$v=19$m=65536,t=3,p=1$c2FsdHlzYWx0eXNhbHQxMg$4Q5s+f6Z1X8cQ9W+b1v8v+V8Y7n0G1kZ9W6M0m2tQ8s';

describe('Auth domain primitives and entities', () => {
  it('normalizes EmailVo and validates format', () => {
    const email = EmailVo.create('  Super.Admin@Example.COM ');
    expect(email.value).toBe('super.admin@example.com');
    expect(() => EmailVo.create('not-an-email')).toThrow();
  });

  it('enforces Argon2id prefix in PasswordHashVo', () => {
    expect(PasswordHashVo.create(SAMPLE_HASH).value).toBe(SAMPLE_HASH);
    expect(() => PasswordHashVo.create('sha256:plaintext')).toThrow();
  });

  it('computes and compares TokenFingerprintVo in constant time', () => {
    const fp1 = TokenFingerprintVo.fromRawToken('raw-refresh-token-1');
    const fp2 = TokenFingerprintVo.fromRawToken('raw-refresh-token-1');
    const fp3 = TokenFingerprintVo.fromRawToken('raw-refresh-token-2');

    expect(fp1.matches(fp2)).toBe(true);
    expect(fp1.matches(fp3)).toBe(false);
  });

  it('manages AdminUserEntity lifecycle transitions', () => {
    const now = new Date('2026-12-08T10:00:00.000Z');
    const admin = AdminUserEntity.createEnvSeeded({
      id: '11111111-1111-4111-8111-111111111111',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: EmailVo.create('ada@fitness.dev'),
      passwordHash: PasswordHashVo.create(SAMPLE_HASH),
      now,
    });

    expect(admin.role).toBe(AdminRole.SUPER_ADMIN);
    expect(admin.status).toBe(AdminStatus.ACTIVE);
    expect(admin.provisioningSource).toBe(AdminProvisioningSource.ENV_SEED);
    expect(admin.credentialVersion).toBe(1);

    admin.rotatePassword(PasswordHashVo.create(`${SAMPLE_HASH}2`), new Date(now.getTime() + 1000));
    expect(admin.credentialVersion).toBe(2);

    admin.deactivate(new Date(now.getTime() + 2000));
    expect(admin.isActive()).toBe(false);
    expect(admin.credentialVersion).toBe(3);

    admin.reactivate({
      firstName: 'Ada',
      lastName: 'Byron',
      passwordHash: PasswordHashVo.create(SAMPLE_HASH),
      now: new Date(now.getTime() + 3000),
    });
    expect(admin.isActive()).toBe(true);
    expect(admin.deactivatedAt).toBeNull();
    expect(admin.credentialVersion).toBe(4);
  });

  it('caps session touch expiration by absoluteExpiresAt and tracks revocation', () => {
    const now = new Date('2026-12-08T10:00:00.000Z');
    const absoluteExpiresAt = new Date('2026-12-10T10:00:00.000Z');
    const session = AdminAuthSessionEntity.create({
      id: '22222222-2222-4222-8222-222222222222',
      adminUserId: '11111111-1111-4111-8111-111111111111',
      tokenFamilyId: '33333333-3333-4333-8333-333333333333',
      credentialVersion: 1,
      userAgent: 'Mozilla/5.0 Chrome/130.0',
      ipAddress: '127.0.0.1',
      deviceName: 'Google Chrome on Windows',
      expiresAt: new Date('2026-12-09T10:00:00.000Z'),
      absoluteExpiresAt,
      now,
    });

    session.touch(now, new Date('2026-12-20T10:00:00.000Z'));
    expect(session.expiresAt.toISOString()).toBe(absoluteExpiresAt.toISOString());
    expect(session.isValidFor(now, 1)).toBe(true);
    expect(session.isValidFor(now, 2)).toBe(false);

    session.revoke(SessionRevocationReason.LOGOUT, now);
    expect(session.isRevoked()).toBe(true);
    expect(session.isValidFor(now, 1)).toBe(false);
  });
});
