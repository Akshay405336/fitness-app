import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule as NestPinoLoggerModule } from 'nestjs-pino';

import { type LoggerConfig } from '@/config/logger.config';

import { buildPinoParams } from './logger.config';

@Global()
@Module({
  imports: [
    NestPinoLoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const config = configService.getOrThrow<LoggerConfig>('logger');
        return buildPinoParams(config);
      },
    }),
  ],
  exports: [NestPinoLoggerModule],
})
export class AppLoggerModule {}
