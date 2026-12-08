import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '@/app.module';
import { configureApp } from '@/bootstrap/configure-app';
import { DatabaseHealthService } from '@/common/infrastructure/database/database-health.service';

describe('Health & Core Pipeline (e2e)', () => {
  let app: NestExpressApplication;
  const mockDatabaseHealth = {
    checkReadiness: jest.fn().mockResolvedValue({ status: 'up' }),
  };

  beforeAll(async () => {
    process.env['NODE_ENV'] = 'test';
    process.env['DATABASE_URL'] = 'postgresql://postgres:postgres@localhost:5432/fitness_test';
    process.env['LOG_LEVEL'] = 'silent';
    process.env['LOG_PRETTY'] = 'false';
    process.env['SWAGGER_ENABLED'] = 'true';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DatabaseHealthService)
      .useValue(mockDatabaseHealth)
      .compile();

    app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health/live returns liveness status and X-Request-Id header', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health/live')
      .set('X-Request-Id', 'req_test_123')
      .expect(200);

    expect(res.headers['x-request-id']).toBe('req_test_123');
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('fitness-api');
  });

  it('GET /api/v1/health/ready returns 200 when dependencies are up and 503 when database is down', async () => {
    mockDatabaseHealth.checkReadiness.mockResolvedValueOnce({ status: 'up' });
    const okRes = await request(app.getHttpServer()).get('/api/v1/health/ready').expect(200);
    expect(okRes.body.status).toBe('ok');

    mockDatabaseHealth.checkReadiness.mockResolvedValueOnce({
      status: 'down',
      message: 'Connection refused',
    });
    const downRes = await request(app.getHttpServer()).get('/api/v1/health/ready').expect(503);
    expect(downRes.body.status).toBe('error');
  });

  it('returns standard ApiErrorResponse envelope on unknown routes', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/non-existent-endpoint').expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(typeof res.body.requestId).toBe('string');
    expect(typeof res.body.timestamp).toBe('string');
  });

  it('serves Swagger OpenAPI JSON when enabled', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/docs-json').expect(200);

    expect(res.body.openapi).toBeDefined();
    expect(res.body.info.title).toBe('Fitness Platform API');
    expect(res.body.paths['/api/v1/health/live']).toBeDefined();
  });
});
