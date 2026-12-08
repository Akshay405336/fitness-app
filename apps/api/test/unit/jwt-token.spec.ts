import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { JwtTokenService } from '@/common/infrastructure/jwt/jwt-token.service';

describe('JWT infrastructure service', () => {
  const createService = (enabled = true) => {
    const configService = {
      getOrThrow: () => ({
        enabled,
        accessSecret: 'access-secret-minimum-thirty-two-characters-long',
        refreshSecret: 'refresh-secret-minimum-thirty-two-characters-long',
        accessExpiresIn: '15m',
        refreshExpiresIn: '7d',
        issuer: 'fitness-platform',
        audience: 'fitness-platform-clients',
      }),
    } as unknown as ConfigService;

    return new JwtTokenService(new JwtService(), configService);
  };

  it('signs and verifies access and refresh tokens with strict purpose enforcement', async () => {
    const service = createService(true);
    const accessToken = await service.sign({
      subject: 'user-123',
      purpose: 'access',
      claims: { role: 'admin' },
    });

    const verified = await service.verify(accessToken, { purpose: 'access' });
    expect(verified.sub).toBe('user-123');
    expect(verified.purpose).toBe('access');
    expect(verified['role']).toBe('admin');

    await expect(service.verify(accessToken, { purpose: 'refresh' })).rejects.toThrow();
  });

  it('rejects expired or tampered tokens', async () => {
    const service = createService(true);
    const expiredToken = await service.sign({
      subject: 'user-123',
      purpose: 'access',
      expiresIn: '-10s',
    });

    await expect(service.verify(expiredToken, { purpose: 'access' })).rejects.toThrow();
    await expect(service.verify('invalid.jwt.token', { purpose: 'access' })).rejects.toThrow();
  });

  it('fails explicitly when JWT infrastructure is disabled', async () => {
    const service = createService(false);
    await expect(service.sign({ subject: 'user-123', purpose: 'access' })).rejects.toThrow(
      /disabled/i,
    );
  });
});
