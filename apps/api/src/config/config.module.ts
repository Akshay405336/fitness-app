import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { appConfig } from './app.config';
import { authConfig } from './auth.config';
import { corsConfig } from './cors.config';
import { databaseConfig } from './database.config';
import { validateEnv } from './env.validation';
import { jwtConfig } from './jwt.config';
import { loggerConfig } from './logger.config';
import { mailConfig } from './mail.config';
import { redisConfig } from './redis.config';
import { securityConfig } from './security.config';
import { storageConfig } from './storage.config';
import { swaggerConfig } from './swagger.config';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
      validate: validateEnv,
      load: [
        appConfig,
        authConfig,
        databaseConfig,
        corsConfig,
        securityConfig,
        jwtConfig,
        redisConfig,
        storageConfig,
        mailConfig,
        loggerConfig,
        swaggerConfig,
      ],
    }),
  ],
  exports: [ConfigModule],
})
export class AppConfigModule {}
