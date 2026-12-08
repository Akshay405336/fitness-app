import { registerAs } from '@nestjs/config';

export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  isProduction: boolean;
  name: string;
  port: number;
  host: string;
  apiPrefix: string;
  timezone: string;
}

export const appConfig = registerAs('app', (): AppConfig => {
  const nodeEnv = (process.env['NODE_ENV'] as AppConfig['nodeEnv']) || 'development';
  return {
    nodeEnv,
    isProduction: nodeEnv === 'production',
    name: process.env['APP_NAME'] ?? 'Fitness Platform API',
    port: Number(process.env['APP_PORT'] ?? 4000),
    host: process.env['APP_HOST'] ?? '0.0.0.0',
    apiPrefix: (process.env['API_PREFIX'] ?? 'api/v1').replace(/^\/+|\/+$/g, ''),
    timezone: process.env['APP_TIMEZONE'] ?? 'UTC',
  };
});
