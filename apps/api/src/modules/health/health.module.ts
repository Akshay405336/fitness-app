import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TerminusModule } from '@nestjs/terminus';

import { HEALTH_CHECK_PORT } from './application/ports/health-check.port';
import { CheckLivenessHandler } from './application/queries/check-liveness/check-liveness.handler';
import { CheckReadinessHandler } from './application/queries/check-readiness/check-readiness.handler';
import { SystemHealthAdapter } from './infrastructure/adapters/system-health.adapter';
import { HealthController } from './presentation/controllers/health.controller';

const QueryHandlers = [CheckLivenessHandler, CheckReadinessHandler];

@Module({
  imports: [CqrsModule, TerminusModule],
  controllers: [HealthController],
  providers: [
    ...QueryHandlers,
    SystemHealthAdapter,
    {
      provide: HEALTH_CHECK_PORT,
      useExisting: SystemHealthAdapter,
    },
  ],
})
export class HealthModule {}
