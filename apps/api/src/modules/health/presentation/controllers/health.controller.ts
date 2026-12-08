import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { type Response } from 'express';

import { SkipResponseEnvelope } from '@/common/presentation/decorators/skip-response-envelope.decorator';
import { CheckLivenessQuery } from '@/modules/health/application/queries/check-liveness/check-liveness.query';
import { type CheckLivenessResult } from '@/modules/health/application/queries/check-liveness/check-liveness.result';
import { CheckReadinessQuery } from '@/modules/health/application/queries/check-readiness/check-readiness.query';
import { type CheckReadinessResult } from '@/modules/health/application/queries/check-readiness/check-readiness.result';
import {
  LivenessResponseDto,
  ReadinessResponseDto,
} from '@/modules/health/presentation/dto/health-response.dto';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('live')
  @SkipResponseEnvelope()
  @ApiOperation({ summary: 'Liveness probe confirming API process availability' })
  @ApiResponse({ status: 200, type: LivenessResponseDto })
  async checkLiveness(): Promise<CheckLivenessResult> {
    return this.queryBus.execute<CheckLivenessQuery, CheckLivenessResult>(new CheckLivenessQuery());
  }

  @Get('ready')
  @SkipResponseEnvelope()
  @ApiOperation({
    summary: 'Readiness probe verifying PostgreSQL and enabled infrastructure dependencies',
  })
  @ApiResponse({ status: 200, type: ReadinessResponseDto })
  @ApiResponse({ status: 503, type: ReadinessResponseDto })
  async checkReadiness(
    @Res({ passthrough: true }) response: Response,
  ): Promise<CheckReadinessResult> {
    const result = await this.queryBus.execute<CheckReadinessQuery, CheckReadinessResult>(
      new CheckReadinessQuery(),
    );

    if (result.status !== 'ok') {
      response.status(HttpStatus.SERVICE_UNAVAILABLE);
    }

    return result;
  }
}
