import { registerAs } from '@nestjs/config';

export interface JwtConfig {
  enabled: boolean;
  accessSecret: string | undefined;
  refreshSecret: string | undefined;
  accessExpiresIn: string;
  refreshExpiresIn: string;
  issuer: string;
  audience: string;
}

export const jwtConfig = registerAs('jwt', (): JwtConfig => ({
  enabled: process.env['JWT_ENABLED'] === 'true' || process.env['JWT_ENABLED'] === '1',
  accessSecret: process.env['JWT_ACCESS_SECRET'] || undefined,
  refreshSecret: process.env['JWT_REFRESH_SECRET'] || undefined,
  accessExpiresIn: process.env['JWT_ACCESS_EXPIRES_IN'] ?? '15m',
  refreshExpiresIn: process.env['JWT_REFRESH_EXPIRES_IN'] ?? '7d',
  issuer: process.env['JWT_ISSUER'] ?? 'fitness-platform',
  audience: process.env['JWT_AUDIENCE'] ?? 'fitness-admin',
}));
