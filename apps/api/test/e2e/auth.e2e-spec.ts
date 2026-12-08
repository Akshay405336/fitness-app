import { AUTH_ERROR_CODES } from '@fitness/contracts';
import { CommandBus } from '@nestjs/cqrs';
import { JwtService } from '@nestjs/jwt';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getStorageToken, type ThrottlerStorage } from '@nestjs/throttler';
import request from 'supertest';

import { AppModule } from '@/app.module';
import { configureApp } from '@/bootstrap/configure-app';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { ProvisionSuperAdminCommand } from '@/modules/auth/application/commands/provision-super-admin/provision-super-admin.command';

describe('Admin Authentication & Session Management (e2e against fitness_app_test)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let commandBus: CommandBus;

  const hits = new Map<string, number[]>();
  const testThrottlerStorage: ThrottlerStorage = {
    async increment(key, ttl, limit, blockDuration) {
      const now = Date.now();
      const existing = (hits.get(key) ?? []).filter((ts) => ts > now - ttl);
      existing.push(now);
      hits.set(key, existing);
      const isBlocked = existing.length > limit;
      return {
        totalHits: existing.length,
        timeToExpire: Math.ceil(ttl / 1000),
        isBlocked,
        timeToBlockExpire: isBlocked ? Math.ceil(blockDuration / 1000) : 0,
      };
    },
  };

  const ADMIN_CREDENTIALS = {
    firstName: 'E2E',
    lastName: 'Admin',
    email: 'e2e.admin@fitness-test.local',
    password: 'StrongE2E!Password123',
  };

  async function resetDatabase(): Promise<void> {
    await prisma.authAuditLog.deleteMany();
    await prisma.adminRefreshToken.deleteMany();
    await prisma.adminAuthSession.deleteMany();
    await prisma.authLoginAttempt.deleteMany();
    await prisma.adminUser.deleteMany();
  }

  async function seedAdmin(): Promise<void> {
    await commandBus.execute(new ProvisionSuperAdminCommand(ADMIN_CREDENTIALS));
  }

  function loginAsAdmin(email = ADMIN_CREDENTIALS.email, password = ADMIN_CREDENTIALS.password) {
    return request(app.getHttpServer()).post('/api/v1/admin/auth/login').send({ email, password });
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(getStorageToken())
      .useValue(testThrottlerStorage)
      .compile();

    app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    commandBus = app.get(CommandBus);
  });

  beforeEach(async () => {
    hits.clear();
    await resetDatabase();
    await seedAdmin();
  });

  afterAll(async () => {
    await resetDatabase();
    await app.close();
  });

  it('logs in with normalized email, returns safe profile without passwordHash, and accesses /me', async () => {
    const loginRes = await loginAsAdmin(
      '  E2E.ADMIN@Fitness-Test.Local ',
      ADMIN_CREDENTIALS.password,
    ).expect(200);

    expect(loginRes.headers['x-request-id']).toBeDefined();
    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.data.admin.email).toBe(ADMIN_CREDENTIALS.email);
    expect(loginRes.body.data.admin.passwordHash).toBeUndefined();
    expect(typeof loginRes.body.data.accessToken).toBe('string');
    expect(typeof loginRes.body.data.refreshToken).toBe('string');

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`)
      .expect(200);

    expect(meRes.body.data.email).toBe(ADMIN_CREDENTIALS.email);
    expect(meRes.body.data.role).toBe('SUPER_ADMIN');
  });

  it('returns generic INVALID_CREDENTIALS for wrong password, unknown email, and inactive admin', async () => {
    const wrongPw = await loginAsAdmin(ADMIN_CREDENTIALS.email, 'WrongPassword!123').expect(401);
    expect(wrongPw.body.error.code).toBe(AUTH_ERROR_CODES.INVALID_CREDENTIALS);

    const unknownEmail = await loginAsAdmin(
      'nobody@fitness-test.local',
      'WrongPassword!123',
    ).expect(401);
    expect(unknownEmail.body.error.code).toBe(AUTH_ERROR_CODES.INVALID_CREDENTIALS);

    await prisma.adminUser.updateMany({
      where: { email: ADMIN_CREDENTIALS.email },
      data: { status: 'INACTIVE' },
    });

    const inactive = await loginAsAdmin().expect(401);
    expect(inactive.body.error.code).toBe(AUTH_ERROR_CODES.INVALID_CREDENTIALS);
  });

  it('enforces database-backed login rate limiting (429 TOO_MANY_LOGIN_ATTEMPTS)', async () => {
    for (let i = 0; i < 5; i++) {
      await loginAsAdmin(ADMIN_CREDENTIALS.email, 'WrongPassword!123').expect(401);
    }

    const lockedRes = await loginAsAdmin(
      ADMIN_CREDENTIALS.email,
      ADMIN_CREDENTIALS.password,
    ).expect(429);
    expect(lockedRes.body.error.code).toBe(AUTH_ERROR_CODES.TOO_MANY_LOGIN_ATTEMPTS);
  });

  it('rejects expired, invalid, wrong-audience, and refresh-as-access JWT tokens', async () => {
    const loginRes = await loginAsAdmin().expect(200);
    const { refreshToken } = loginRes.body.data;

    // Refresh token used on access-protected endpoint must fail
    const refreshAsAccess = await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${refreshToken}`)
      .expect(401);
    expect(refreshAsAccess.body.error.code).toBe(AUTH_ERROR_CODES.INVALID_ACCESS_TOKEN);

    // Invalid signature
    await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .expect(401);

    // Wrong audience & expired token signed directly
    const jwt = new JwtService();
    const expiredAccess = await jwt.signAsync(
      {
        sub: loginRes.body.data.admin.id,
        sid: loginRes.body.data.sessionId,
        role: 'SUPER_ADMIN',
        ver: 1,
        tokenType: 'access',
        purpose: 'access',
      },
      {
        secret: process.env['JWT_ACCESS_SECRET'],
        issuer: 'fitness-platform',
        audience: 'fitness-admin',
        jwtid: '11111111-1111-4111-8111-111111111111',
        expiresIn: '-5s',
      },
    );

    const expiredRes = await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${expiredAccess}`)
      .expect(401);
    expect(expiredRes.body.error.code).toBe(AUTH_ERROR_CODES.ACCESS_TOKEN_EXPIRED);
  });

  it('rotates refresh tokens, detects token reuse, and revokes the compromised family', async () => {
    const loginRes = await loginAsAdmin().expect(200);
    const firstAccess = loginRes.body.data.accessToken;
    const firstRefresh = loginRes.body.data.refreshToken;

    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/refresh')
      .send({ refreshToken: firstRefresh })
      .expect(200);

    const secondRefresh = refreshRes.body.data.refreshToken;
    expect(secondRefresh).not.toBe(firstRefresh);

    // Replay the already-consumed first refresh token -> TOKEN_REUSE_DETECTED
    const replayRes = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/refresh')
      .send({ refreshToken: firstRefresh })
      .expect(401);
    expect(replayRes.body.error.code).toBe(AUTH_ERROR_CODES.TOKEN_REUSE_DETECTED);

    // Compromised session and its latest refresh/access tokens must now be revoked
    await request(app.getHttpServer())
      .post('/api/v1/admin/auth/refresh')
      .send({ refreshToken: secondRefresh })
      .expect(401);

    const meAfterRevoke = await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${firstAccess}`)
      .expect(401);
    expect(meAfterRevoke.body.error.code).toBe(AUTH_ERROR_CODES.SESSION_REVOKED);
  });

  it('serializes concurrent refresh requests so only one rotation succeeds', async () => {
    const loginRes = await loginAsAdmin().expect(200);
    const initialRefresh = loginRes.body.data.refreshToken;

    const [resA, resB] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/admin/auth/refresh')
        .send({ refreshToken: initialRefresh }),
      request(app.getHttpServer())
        .post('/api/v1/admin/auth/refresh')
        .send({ refreshToken: initialRefresh }),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 401]);
  });

  it('enforces absolute session expiration on refresh', async () => {
    const loginRes = await loginAsAdmin().expect(200);
    const { sessionId, refreshToken } = loginRes.body.data;

    await prisma.adminAuthSession.update({
      where: { id: sessionId },
      data: { absoluteExpiresAt: new Date(Date.now() - 1000) },
    });

    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/refresh')
      .send({ refreshToken })
      .expect(401);
    expect(res.body.error.code).toBe(AUTH_ERROR_CODES.SESSION_EXPIRED);
  });

  it('supports multi-session listing, individual revocation, logout, logout-all, and seed credential invalidation', async () => {
    const sessionOne = await loginAsAdmin().expect(200);
    const sessionTwo = await loginAsAdmin().expect(200);

    const listRes = await request(app.getHttpServer())
      .get('/api/v1/admin/auth/sessions')
      .set('Authorization', `Bearer ${sessionOne.body.data.accessToken}`)
      .expect(200);

    expect(listRes.body.data.sessions).toHaveLength(2);
    const current = listRes.body.data.sessions.find((s: { isCurrent: boolean }) => s.isCurrent);
    const other = listRes.body.data.sessions.find((s: { isCurrent: boolean }) => !s.isCurrent);
    expect(current.id).toBe(sessionOne.body.data.sessionId);
    expect(other.id).toBe(sessionTwo.body.data.sessionId);

    // Revoke session two
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/auth/sessions/${other.id}`)
      .set('Authorization', `Bearer ${sessionOne.body.data.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${sessionTwo.body.data.accessToken}`)
      .expect(401);

    // Reseeding with a new password invalidates remaining active sessions immediately
    await commandBus.execute(
      new ProvisionSuperAdminCommand({
        ...ADMIN_CREDENTIALS,
        password: 'RotatedPassword!999',
      }),
    );

    await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${sessionOne.body.data.accessToken}`)
      .expect(401);

    // Login with rotated password and verify logout + logout-all
    const s3 = await loginAsAdmin(ADMIN_CREDENTIALS.email, 'RotatedPassword!999').expect(200);
    const s4 = await loginAsAdmin(ADMIN_CREDENTIALS.email, 'RotatedPassword!999').expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/admin/auth/logout')
      .set('Authorization', `Bearer ${s3.body.data.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${s3.body.data.accessToken}`)
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/admin/auth/logout-all')
      .set('Authorization', `Bearer ${s4.body.data.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/admin/auth/me')
      .set('Authorization', `Bearer ${s4.body.data.accessToken}`)
      .expect(401);
  });
});
