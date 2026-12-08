import { ConfigService } from '@nestjs/config';
import { type NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

import { type CorsConfig } from '@/config/cors.config';
import { type SecurityConfig } from '@/config/security.config';

export function configureSecurity(app: NestExpressApplication, configService: ConfigService): void {
  const cors = configService.getOrThrow<CorsConfig>('cors');
  const security = configService.getOrThrow<SecurityConfig>('security');

  if (security.trustProxy) {
    app.set('trust proxy', 1);
  }

  app.use(helmet());

  app.useBodyParser('json', { limit: security.bodySizeLimit });
  app.useBodyParser('urlencoded', { extended: true, limit: security.bodySizeLimit });

  app.enableCors({
    origin: cors.origins,
    credentials: cors.credentials,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Correlation-Id'],
    exposedHeaders: ['X-Request-Id', 'X-Correlation-Id'],
  });
}
