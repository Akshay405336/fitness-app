import { ConfigService } from '@nestjs/config';
import { type NestExpressApplication } from '@nestjs/platform-express';

import { type AppConfig } from '@/config/app.config';

import { configureSecurity } from './configure-security';
import { configureSwagger } from './configure-swagger';

export function configureApp(app: NestExpressApplication): ConfigService {
  const configService = app.get(ConfigService);
  const appCfg = configService.getOrThrow<AppConfig>('app');

  app.setGlobalPrefix(appCfg.apiPrefix);
  app.enableShutdownHooks();

  configureSecurity(app, configService);
  configureSwagger(app, configService);

  return configService;
}
