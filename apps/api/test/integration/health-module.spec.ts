import { Test } from '@nestjs/testing';

import { CacheModule } from '@/common/infrastructure/cache/cache.module';
import { ClockModule } from '@/common/infrastructure/clock/clock.module';
import { DatabaseModule } from '@/common/infrastructure/database/database.module';
import { DatabaseHealthService } from '@/common/infrastructure/database/database-health.service';
import { AppConfigModule } from '@/config/config.module';
import {
  HEALTH_CHECK_PORT,
  type HealthCheckPort,
} from '@/modules/health/application/ports/health-check.port';
import { HealthModule } from '@/modules/health/health.module';
import { HealthController } from '@/modules/health/presentation/controllers/health.controller';

describe('HealthModule integration', () => {
  beforeAll(() => {
    process.env['NODE_ENV'] = 'test';
    process.env['DATABASE_URL'] = 'postgresql://postgres:postgres@localhost:5432/fitness_test';
  });

  it('executes liveness and readiness queries through CQRS QueryBus', async () => {
    const mockHealthPort: HealthCheckPort = {
      checkReadiness: async () => ({
        status: 'ok',
        info: { database: { status: 'up' } },
        details: { database: { status: 'up' } },
      }),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [AppConfigModule, ClockModule, DatabaseModule, CacheModule, HealthModule],
    })
      .overrideProvider(DatabaseHealthService)
      .useValue({ checkReadiness: async () => ({ status: 'up' }) })
      .overrideProvider(HEALTH_CHECK_PORT)
      .useValue(mockHealthPort)
      .compile();

    await moduleRef.init();
    const controller = moduleRef.get(HealthController);

    const live = await controller.checkLiveness();
    expect(live.status).toBe('ok');
    expect(live.service).toBe('fitness-api');

    const mockResponse = { status: jest.fn() } as unknown as Parameters<
      HealthController['checkReadiness']
    >[0];
    const ready = await controller.checkReadiness(mockResponse);
    expect(ready.status).toBe('ok');
    expect(ready.details['database']?.status).toBe('up');

    await moduleRef.close();
  });
});
