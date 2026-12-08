import { registerAs } from '@nestjs/config';

export interface RedisConfig {
  enabled: boolean;
  url: string | undefined;
}

export const redisConfig = registerAs('redis', (): RedisConfig => ({
  enabled: process.env['REDIS_ENABLED'] === 'true' || process.env['REDIS_ENABLED'] === '1',
  url: process.env['REDIS_URL'] || undefined,
}));
