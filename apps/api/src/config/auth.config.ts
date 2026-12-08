import { registerAs } from '@nestjs/config';

export interface AuthConfig {
  maxLoginAttempts: number;
  loginLockDurationMinutes: number;
  sessionAbsoluteLifetimeDays: number;
  cookieSecure: boolean;
  cookieSameSite: 'lax' | 'strict' | 'none';
}

export const authConfig = registerAs('auth', (): AuthConfig => ({
  maxLoginAttempts: Number(process.env['AUTH_MAX_LOGIN_ATTEMPTS'] ?? 5),
  loginLockDurationMinutes: Number(process.env['AUTH_LOGIN_LOCK_DURATION_MINUTES'] ?? 15),
  sessionAbsoluteLifetimeDays: Number(process.env['AUTH_SESSION_ABSOLUTE_LIFETIME_DAYS'] ?? 30),
  cookieSecure:
    process.env['AUTH_COOKIE_SECURE'] === 'true' || process.env['AUTH_COOKIE_SECURE'] === '1',
  cookieSameSite: (process.env['AUTH_COOKIE_SAME_SITE'] as AuthConfig['cookieSameSite']) ?? 'lax',
}));
