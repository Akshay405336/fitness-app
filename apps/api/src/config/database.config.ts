import { registerAs } from '@nestjs/config';

export interface DatabaseConfig {
  url: string;
  poolMax: number;
  idleTimeoutMs: number;
  connectionTimeoutMs: number;
}

export const databaseConfig = registerAs('database', (): DatabaseConfig => ({
  url: process.env['DATABASE_URL'] ?? '',
  poolMax: Number(process.env['DATABASE_POOL_MAX'] ?? 10),
  idleTimeoutMs: Number(process.env['DATABASE_IDLE_TIMEOUT_MS'] ?? 30000),
  connectionTimeoutMs: Number(process.env['DATABASE_CONNECTION_TIMEOUT_MS'] ?? 5000),
}));
