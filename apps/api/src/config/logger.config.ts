import { registerAs } from '@nestjs/config';

export interface LoggerConfig {
  level: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
  pretty: boolean;
}

export const loggerConfig = registerAs('logger', (): LoggerConfig => ({
  level: (process.env['LOG_LEVEL'] as LoggerConfig['level']) ?? 'debug',
  pretty: process.env['LOG_PRETTY'] === 'true' || process.env['LOG_PRETTY'] === '1',
}));
