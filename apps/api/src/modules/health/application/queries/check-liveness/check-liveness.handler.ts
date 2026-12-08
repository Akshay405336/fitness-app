import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { type ClockPort } from '@/common/application/ports/clock.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { CheckLivenessQuery } from './check-liveness.query';
import { type CheckLivenessResult } from './check-liveness.result';

@QueryHandler(CheckLivenessQuery)
export class CheckLivenessHandler implements IQueryHandler<
  CheckLivenessQuery,
  CheckLivenessResult
> {
  constructor(
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async execute(): Promise<CheckLivenessResult> {
    return {
      status: 'ok',
      service: 'fitness-api',
      timestamp: this.clock.now().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }
}
