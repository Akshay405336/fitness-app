import { NestFactory } from '@nestjs/core';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';

import { type AppConfig } from '@/config/app.config';
import { type SwaggerConfig } from '@/config/swagger.config';

import { AppModule } from './app.module';
import { configureApp } from './bootstrap/configure-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });

  const logger = app.get(Logger);
  app.useLogger(logger);

  const configService = configureApp(app);
  const appCfg = configService.getOrThrow<AppConfig>('app');
  const swaggerCfg = configService.getOrThrow<SwaggerConfig>('swagger');

  await app.listen(appCfg.port, appCfg.host);

  logger.log(`API listening on http://${appCfg.host}:${appCfg.port}/${appCfg.apiPrefix}`);
  if (swaggerCfg.enabled) {
    logger.log(
      `Swagger documentation available at http://${appCfg.host}:${appCfg.port}/${appCfg.apiPrefix}/${swaggerCfg.path}`,
    );
  }
}

void bootstrap();
