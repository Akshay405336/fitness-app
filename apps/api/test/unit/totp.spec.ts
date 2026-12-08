import * as OTPAuth from 'otpauth';

import { TotpService } from '@/common/infrastructure/totp/totp.service';

describe('TOTP infrastructure service', () => {
  it('generates a secure secret and verifies valid TOTP tokens', () => {
    const service = new TotpService();
    const { secret, otpAuthUri } = service.generateSecret('admin@fitness.dev');

    expect(secret.length).toBeGreaterThanOrEqual(16);
    expect(otpAuthUri).toContain('otpauth://totp/');
    expect(otpAuthUri).toContain('admin%40fitness.dev');

    const totp = new OTPAuth.TOTP({
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secret),
    });

    const validCode = totp.generate();
    expect(service.verifyToken(secret, validCode)).toBe(true);
    expect(service.verifyToken(secret, '000000')).toBe(validCode === '000000');
    expect(service.verifyToken(secret, 'invalid')).toBe(false);
  });

  it('rejects out-of-bounds verification windows', () => {
    const service = new TotpService();
    const { secret } = service.generateSecret('admin@fitness.dev');

    expect(() => service.verifyToken(secret, '123456', 5)).toThrow(/window/i);
  });
});
