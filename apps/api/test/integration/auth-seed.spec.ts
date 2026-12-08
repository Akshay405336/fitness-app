import { randomUUID } from 'node:crypto';

import { CommandBus } from '@nestjs/cqrs';
import { Test } from '@nestjs/testing';

import { AppModule } from '@/app.module';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { ProvisionSuperAdminCommand } from '@/modules/auth/application/commands/provision-super-admin/provision-super-admin.command';
import { type ProvisionSuperAdminResult } from '@/modules/auth/application/commands/provision-super-admin/provision-super-admin.result';
import { AUTH_AUDIT_LOG_PORT } from '@/modules/auth/application/ports/auth-audit-log.port';
import { AuthAuditEventType } from '@/modules/auth/domain/enums/admin-auth.enums';

describe('Super Admin seed lifecycle (integration against fitness_app_test)', () => {
  let prisma: PrismaService;
  let commandBus: CommandBus;
  let closeApp: () => Promise<void>;

  const FIRST_ADMIN = {
    firstName: 'First',
    lastName: 'Admin',
    email: 'super.one@fitness-test.local',
    password: 'StrongPassword!123',
  };

  async function resetTestAuthTables(): Promise<void> {
    await prisma.authAuditLog.deleteMany();
    await prisma.adminRefreshToken.deleteMany();
    await prisma.adminAuthSession.deleteMany();
    await prisma.authLoginAttempt.deleteMany();
    await prisma.adminUser.deleteMany();
  }

  async function seedDummySession(adminUserId: string, credentialVersion: number): Promise<string> {
    const sessionId = randomUUID();
    const now = new Date();
    const expires = new Date(now.getTime() + 86_400_000);
    await prisma.adminAuthSession.create({
      data: {
        id: sessionId,
        adminUserId,
        tokenFamilyId: randomUUID(),
        credentialVersion,
        expiresAt: expires,
        absoluteExpiresAt: expires,
      },
    });
    await prisma.adminRefreshToken.create({
      data: {
        id: randomUUID(),
        sessionId,
        tokenId: randomUUID(),
        tokenHash: 'a'.repeat(64),
        expiresAt: expires,
      },
    });
    return sessionId;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const app = moduleRef.createNestApplication();
    await app.init();

    prisma = app.get(PrismaService);
    commandBus = app.get(CommandBus);
    closeApp = () => app.close();
  });

  beforeEach(async () => {
    await resetTestAuthTables();
  });

  afterAll(async () => {
    await resetTestAuthTables();
    await closeApp();
  });

  it('Scenario 1 & 2: creates first active admin and stays idempotent on identical seed', async () => {
    const firstResult = await commandBus.execute<
      ProvisionSuperAdminCommand,
      ProvisionSuperAdminResult
    >(new ProvisionSuperAdminCommand(FIRST_ADMIN));

    expect(firstResult).toEqual({
      action: 'CREATED',
      activeEnvSeededAdmins: 1,
      revokedSessionCount: 0,
    });

    const created = await prisma.adminUser.findUniqueOrThrow({
      where: { email: FIRST_ADMIN.email },
    });
    expect(created.passwordHash.startsWith('$argon2id$')).toBe(true);

    const sessionId = await seedDummySession(created.id, created.credentialVersion);

    const secondResult = await commandBus.execute<
      ProvisionSuperAdminCommand,
      ProvisionSuperAdminResult
    >(new ProvisionSuperAdminCommand(FIRST_ADMIN));

    expect(secondResult).toEqual({
      action: 'NO_CHANGES',
      activeEnvSeededAdmins: 1,
      revokedSessionCount: 0,
    });

    const afterRepeat = await prisma.adminUser.findUniqueOrThrow({ where: { id: created.id } });
    expect(afterRepeat.passwordHash).toBe(created.passwordHash);
    expect(afterRepeat.credentialVersion).toBe(1);

    const sessionAfterRepeat = await prisma.adminAuthSession.findUniqueOrThrow({
      where: { id: sessionId },
    });
    expect(sessionAfterRepeat.revokedAt).toBeNull();
  });

  it('Scenario 3: name-only update preserves admin ID and active sessions', async () => {
    await commandBus.execute(new ProvisionSuperAdminCommand(FIRST_ADMIN));
    const admin = await prisma.adminUser.findUniqueOrThrow({ where: { email: FIRST_ADMIN.email } });
    const sessionId = await seedDummySession(admin.id, admin.credentialVersion);

    const result = await commandBus.execute<ProvisionSuperAdminCommand, ProvisionSuperAdminResult>(
      new ProvisionSuperAdminCommand({
        ...FIRST_ADMIN,
        firstName: 'Updated',
        lastName: 'Name',
      }),
    );

    expect(result.action).toBe('PROFILE_UPDATED');
    const updated = await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
    expect(updated.firstName).toBe('Updated');
    expect(updated.credentialVersion).toBe(1);

    const session = await prisma.adminAuthSession.findUniqueOrThrow({ where: { id: sessionId } });
    expect(session.revokedAt).toBeNull();
  });

  it('Scenario 4: changed password rotates hash, increments credentialVersion, and revokes sessions', async () => {
    await commandBus.execute(new ProvisionSuperAdminCommand(FIRST_ADMIN));
    const admin = await prisma.adminUser.findUniqueOrThrow({ where: { email: FIRST_ADMIN.email } });
    const sessionId = await seedDummySession(admin.id, admin.credentialVersion);

    const result = await commandBus.execute<ProvisionSuperAdminCommand, ProvisionSuperAdminResult>(
      new ProvisionSuperAdminCommand({
        ...FIRST_ADMIN,
        password: 'NewRotated!Password456',
      }),
    );

    expect(result).toEqual({
      action: 'PASSWORD_UPDATED',
      activeEnvSeededAdmins: 1,
      revokedSessionCount: 1,
    });

    const rotated = await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
    expect(rotated.credentialVersion).toBe(2);
    expect(rotated.passwordHash).not.toBe(admin.passwordHash);

    const session = await prisma.adminAuthSession.findUniqueOrThrow({ where: { id: sessionId } });
    expect(session.revokedAt).not.toBeNull();
    expect(session.revocationReason).toBe('PASSWORD_CHANGED');
  });

  it('Scenario 5: changed email deactivates previous admin, creates new, and reactivates old email cleanly', async () => {
    await commandBus.execute(new ProvisionSuperAdminCommand(FIRST_ADMIN));
    const first = await prisma.adminUser.findUniqueOrThrow({ where: { email: FIRST_ADMIN.email } });
    const sessionId = await seedDummySession(first.id, first.credentialVersion);

    const secondEmail = 'super.two@fitness-test.local';
    const rotateResult = await commandBus.execute<
      ProvisionSuperAdminCommand,
      ProvisionSuperAdminResult
    >(
      new ProvisionSuperAdminCommand({
        firstName: 'Second',
        lastName: 'Admin',
        email: secondEmail,
        password: 'SecondAdmin!Password789',
      }),
    );

    expect(rotateResult.action).toBe('EMAIL_ROTATED');
    expect(rotateResult.activeEnvSeededAdmins).toBe(1);
    expect(rotateResult.revokedSessionCount).toBe(1);

    const firstAfter = await prisma.adminUser.findUniqueOrThrow({ where: { id: first.id } });
    expect(firstAfter.status).toBe('INACTIVE');
    expect(firstAfter.deactivatedAt).not.toBeNull();

    const oldSession = await prisma.adminAuthSession.findUniqueOrThrow({
      where: { id: sessionId },
    });
    expect(oldSession.revokedAt).not.toBeNull();

    // Reactivate the first email again instead of duplicating it
    const reactivateResult = await commandBus.execute<
      ProvisionSuperAdminCommand,
      ProvisionSuperAdminResult
    >(new ProvisionSuperAdminCommand(FIRST_ADMIN));

    expect(reactivateResult.action).toBe('EMAIL_ROTATED_AND_REACTIVATED');
    expect(reactivateResult.activeEnvSeededAdmins).toBe(1);

    const reactivatedFirst = await prisma.adminUser.findUniqueOrThrow({ where: { id: first.id } });
    expect(reactivatedFirst.status).toBe('ACTIVE');
    expect(reactivatedFirst.deactivatedAt).toBeNull();
  });

  it('Scenario 6: invalid configuration aborts seed without modifying database', async () => {
    await commandBus.execute(new ProvisionSuperAdminCommand(FIRST_ADMIN));

    await expect(
      commandBus.execute(
        new ProvisionSuperAdminCommand({
          firstName: 'Bad',
          lastName: 'Config',
          email: 'invalid-email',
          password: 'short',
        }),
      ),
    ).rejects.toThrow(/Invalid Super Admin seed configuration/);

    const count = await prisma.adminUser.count();
    expect(count).toBe(1);
  });

  it('Scenario 7: rolls back transaction atomically when audit persistence fails mid-seed', async () => {
    const failingAuditModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AUTH_AUDIT_LOG_PORT)
      .useValue({
        record: async () => {
          throw new Error('Simulated audit failure');
        },
      })
      .compile();

    const app = failingAuditModule.createNestApplication();
    await app.init();

    try {
      const bus = app.get(CommandBus);
      await expect(bus.execute(new ProvisionSuperAdminCommand(FIRST_ADMIN))).rejects.toThrow(
        /Simulated audit failure/,
      );

      const count = await prisma.adminUser.count();
      expect(count).toBe(0);
    } finally {
      await app.close();
    }
  });

  it('prevents concurrent seeds from creating multiple active ENV_SEED Super Admins', async () => {
    const results = await Promise.all([
      commandBus.execute<ProvisionSuperAdminCommand, ProvisionSuperAdminResult>(
        new ProvisionSuperAdminCommand(FIRST_ADMIN),
      ),
      commandBus.execute<ProvisionSuperAdminCommand, ProvisionSuperAdminResult>(
        new ProvisionSuperAdminCommand(FIRST_ADMIN),
      ),
    ]);

    const actions = results.map((r) => r.action).sort();
    expect(actions).toEqual(['CREATED', 'NO_CHANGES']);

    const activeCount = await prisma.adminUser.count({
      where: { provisioningSource: 'ENV_SEED', status: 'ACTIVE' },
    });
    expect(activeCount).toBe(1);

    const auditCount = await prisma.authAuditLog.count({
      where: { eventType: AuthAuditEventType.ADMIN_SEEDED },
    });
    expect(auditCount).toBe(1);
  });
});
