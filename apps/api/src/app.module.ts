import { type MiddlewareConsumer, Module, type NestModule, RequestMethod } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { CacheModule } from '@/common/infrastructure/cache/cache.module';
import { ClockModule } from '@/common/infrastructure/clock/clock.module';
import { RequestContextModule } from '@/common/infrastructure/context/request-context.service';
import { CryptoModule } from '@/common/infrastructure/crypto/crypto.module';
import { DatabaseModule } from '@/common/infrastructure/database/database.module';
import { HttpClientModule } from '@/common/infrastructure/http-client/http-client.service';
import { JwtInfrastructureModule } from '@/common/infrastructure/jwt/jwt-infrastructure.module';
import { AppLoggerModule } from '@/common/infrastructure/logger/logger.module';
import { MailModule } from '@/common/infrastructure/mail/mail.module';
import { StorageModule } from '@/common/infrastructure/storage/storage.module';
import { TotpModule } from '@/common/infrastructure/totp/totp.module';
import { GlobalExceptionFilter } from '@/common/presentation/filters/global-exception.filter';
import { ResponseEnvelopeInterceptor } from '@/common/presentation/interceptors/response-envelope.interceptor';
import { RequestIdMiddleware } from '@/common/presentation/middleware/request-id.middleware';
import { AppZodValidationPipe } from '@/common/presentation/pipes/zod-validation.pipe';
import { AppConfigModule } from '@/config/config.module';
import { type SecurityConfig } from '@/config/security.config';
import { AuthModule } from '@/modules/auth/auth.module';
import { HealthModule } from '@/modules/health/health.module';
import { NutritionModule } from '@/modules/nutrition/nutrition.module';
import { WorkoutModule } from '@/modules/workout/workout.module';

@Module({
  imports: [
    AppConfigModule,
    AppLoggerModule,
    RequestContextModule,
    ClockModule,
    DatabaseModule,
    CryptoModule,
    JwtInfrastructureModule,
    TotpModule,
    StorageModule,
    MailModule,
    CacheModule,
    HttpClientModule,
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const security = configService.getOrThrow<SecurityConfig>('security');
        return [
          {
            ttl: security.throttleTtlMs,
            limit: security.throttleLimit,
          },
        ];
      },
    }),
    AuthModule,
    HealthModule,
    WorkoutModule,
    NutritionModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useClass: AppZodValidationPipe,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseEnvelopeInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes({ path: '{*path}', method: RequestMethod.ALL });
  }
}
