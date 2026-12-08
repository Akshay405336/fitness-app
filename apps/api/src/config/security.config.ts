import { registerAs } from '@nestjs/config';

export interface SecurityConfig {
  trustProxy: boolean;
  bodySizeLimit: string;
  throttleTtlMs: number;
  throttleLimit: number;
  encryptionEnabled: boolean;
  encryptionKey: string | undefined;
}

export const securityConfig = registerAs('security', (): SecurityConfig => ({
  trustProxy: process.env['TRUST_PROXY'] === 'true' || process.env['TRUST_PROXY'] === '1',
  bodySizeLimit: process.env['BODY_SIZE_LIMIT'] ?? '1mb',
  throttleTtlMs: Number(process.env['THROTTLE_TTL_MS'] ?? 60000),
  throttleLimit: Number(process.env['THROTTLE_LIMIT'] ?? 100),
  encryptionEnabled:
    process.env['ENCRYPTION_ENABLED'] === 'true' || process.env['ENCRYPTION_ENABLED'] === '1',
  encryptionKey: process.env['ENCRYPTION_KEY'] || undefined,
}));
