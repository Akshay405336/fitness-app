import { type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';

import {
  ApiErrorResponseDto,
  PaginationMetaDto,
} from '@/common/presentation/responses/api-response.dto';
import { type AppConfig } from '@/config/app.config';
import { type SwaggerConfig } from '@/config/swagger.config';

export function configureSwagger(app: INestApplication, configService: ConfigService): void {
  const swagger = configService.getOrThrow<SwaggerConfig>('swagger');
  if (!swagger.enabled) {
    return;
  }

  const appCfg = configService.getOrThrow<AppConfig>('app');

  const builder = new DocumentBuilder()
    .setTitle(swagger.title)
    .setDescription(swagger.description)
    .setVersion(swagger.version)
    .addTag('Health', 'Service liveness and dependency readiness probes')
    .addTag('Admin Authentication', 'Administrator login, token rotation, and session management')
    .addTag('Workout Categories', 'Workout & exercise taxonomy categories')
    .addTag('Muscle Groups', 'Target anatomical muscle groups')
    .addTag('Equipment', 'Exercise equipment master catalog')
    .addTag('Workout Media', 'Authenticated image and video media asset uploads')
    .addTag('Exercises', 'Centralized reusable exercise library')
    .addTag('Workout Packages', 'Program-based workout packages, weeks, days, and builder')
    .addTag('Workout Catalog', 'Published mobile workout catalog read APIs')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Bearer JWT access token',
      },
      'bearer',
    )
    .build();

  const rawDocument = SwaggerModule.createDocument(app, builder, {
    extraModels: [ApiErrorResponseDto, PaginationMetaDto],
  });
  const document = cleanupOpenApiDoc(rawDocument);

  const swaggerRoute = `${appCfg.apiPrefix}/${swagger.path}`;
  SwaggerModule.setup(swaggerRoute, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
}
