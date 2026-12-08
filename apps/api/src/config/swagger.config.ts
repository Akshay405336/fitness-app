import { registerAs } from '@nestjs/config';

export interface SwaggerConfig {
  enabled: boolean;
  path: string;
  title: string;
  description: string;
  version: string;
}

export const swaggerConfig = registerAs('swagger', (): SwaggerConfig => {
  const isProduction = process.env['NODE_ENV'] === 'production';
  const rawEnabled = process.env['SWAGGER_ENABLED'];
  const enabled =
    rawEnabled === undefined || rawEnabled === ''
      ? !isProduction
      : rawEnabled === 'true' || rawEnabled === '1';

  return {
    enabled,
    path: (process.env['SWAGGER_PATH'] ?? 'docs').replace(/^\/+|\/+$/g, ''),
    title: process.env['APP_NAME'] ?? 'Fitness Platform API',
    description: 'REST API documentation for the Fitness Management Platform',
    version: '1.0.0',
  };
});
