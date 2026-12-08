import { registerAs } from '@nestjs/config';

export interface CorsConfig {
  origins: string[];
  credentials: boolean;
}

export const corsConfig = registerAs('cors', (): CorsConfig => {
  const raw = process.env['CORS_ORIGINS'] ?? 'http://localhost:3000';
  const origins = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    origins,
    credentials: !origins.includes('*'),
  };
});
