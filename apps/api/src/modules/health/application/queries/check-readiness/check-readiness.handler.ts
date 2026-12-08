import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  HEALTH_CHECK_PORT,
  type HealthCheckPort,
} from '@/modules/health/application/ports/health-check.port';

import { CheckReadinessQuery } from './check-readiness.query';
import { type CheckReadinessResult } from './check-readiness.result';

@QueryHandler(CheckReadinessQuery)
export class CheckReadinessHandler implements IQueryHandler<
  CheckReadinessQuery,
  CheckReadinessResult
> {
  constructor(
    @Inject(HEALTH_CHECK_PORT)
    private readonly healthCheckPort: HealthCheckPort,
  ) {}

  async execute(): Promise<CheckReadinessResult> {
    return this.healthCheckPort.checkReadiness();
  }
}
