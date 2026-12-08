import { type HealthIndicatorDetail, type ReadinessResponse } from '@fitness/contracts';
import { Injectable } from '@nestjs/common';
import {
  type HealthCheckResult,
  HealthCheckService,
  type HealthIndicatorResult,
  HealthIndicatorService,
} from '@nestjs/terminus';

import { RedisCacheProvider } from '@/common/infrastructure/cache/providers/redis-cache.provider';
import { DatabaseHealthService } from '@/common/infrastructure/database/database-health.service';
import { type HealthCheckPort } from '@/modules/health/application/ports/health-check.port';

function normalizeIndicatorMap(
  source?: Record<string, { status: string; message?: unknown } | undefined>,
): Record<string, HealthIndicatorDetail> | undefined {
  if (!source) {
    return undefined;
  }

  const normalized: Record<string, HealthIndicatorDetail> = {};
  for (const [key, value] of Object.entries(source)) {
    if (!value) {
      continue;
    }
    normalized[key] = {
      status: value.status === 'up' ? 'up' : 'down',
      ...(typeof value.message === 'string' ? { message: value.message } : {}),
    };
  }
  return normalized;
}

@Injectable()
export class SystemHealthAdapter implements HealthCheckPort {
  constructor(
    private readonly health: HealthCheckService,
    private readonly indicator: HealthIndicatorService,
    private readonly databaseHealth: DatabaseHealthService,
    private readonly redisCache: RedisCacheProvider,
  ) {}

  async checkReadiness(): Promise<ReadinessResponse> {
    const checks: Array<() => Promise<HealthIndicatorResult>> = [
      async () => {
        const dbCheck = this.indicator.check('database');
        const result = await this.databaseHealth.checkReadiness();
        return result.status === 'up'
          ? dbCheck.up()
          : dbCheck.down({ message: result.message ?? 'Database unavailable' });
      },
    ];

    if (this.redisCache.isEnabled()) {
      checks.push(async () => {
        const redisCheck = this.indicator.check('redis');
        const healthy = await this.redisCache.isHealthy();
        return healthy ? redisCheck.up() : redisCheck.down({ message: 'Redis ping failed' });
      });
    }

    try {
      const result = await this.health.check(checks);
      return this.toReadinessResponse(result);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'response' in error &&
        typeof (error as { response: unknown }).response === 'object'
      ) {
        const healthResult = (error as { response: HealthCheckResult }).response;
        return this.toReadinessResponse(healthResult);
      }

      return {
        status: 'error',
        error: {
          database: {
            status: 'down',
            message: 'Dependency health check failed',
          },
        },
        details: {
          database: {
            status: 'down',
            message: 'Dependency health check failed',
          },
        },
      };
    }
  }

  private toReadinessResponse(result: HealthCheckResult): ReadinessResponse {
    return {
      status:
        result.status === 'ok'
          ? 'ok'
          : result.status === 'shutting_down'
            ? 'shutting_down'
            : 'error',
      ...(result.info ? { info: normalizeIndicatorMap(result.info) } : {}),
      ...(result.error ? { error: normalizeIndicatorMap(result.error) } : {}),
      details: normalizeIndicatorMap(result.details) ?? {},
    };
  }
}
