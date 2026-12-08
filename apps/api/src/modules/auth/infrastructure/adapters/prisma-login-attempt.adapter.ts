import { createHash, randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import {
  type LoginAttemptLockStatus,
  type LoginAttemptPort,
} from '@/modules/auth/application/ports/login-attempt.port';

interface AttemptRow {
  failedCount: number;
  lockedUntil: Date | null;
}

@Injectable()
export class PrismaLoginAttemptAdapter implements LoginAttemptPort {
  constructor(private readonly prisma: PrismaService) {}

  async checkLockStatus(params: {
    accountIdentifierHash: string;
    ipAddress: string | null;
    now: Date;
  }): Promise<LoginAttemptLockStatus> {
    const keys = this.buildKeys(params.accountIdentifierHash, params.ipAddress);

    const activeLocks = await this.prisma.authLoginAttempt.findMany({
      where: {
        attemptKey: { in: keys },
        lockedUntil: { gt: params.now },
      },
      orderBy: { lockedUntil: 'desc' },
      take: 1,
    });

    const lock = activeLocks[0];
    if (!lock || !lock.lockedUntil) {
      return { isLocked: false, lockedUntil: null, retryAfterSeconds: 0 };
    }

    return {
      isLocked: true,
      lockedUntil: lock.lockedUntil,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((lock.lockedUntil.getTime() - params.now.getTime()) / 1000),
      ),
    };
  }

  async recordFailedAttempt(params: {
    accountIdentifierHash: string;
    ipAddress: string | null;
    now: Date;
    maxAttempts: number;
    lockDurationMinutes: number;
  }): Promise<LoginAttemptLockStatus> {
    const windowMs = params.lockDurationMinutes * 60_000;
    const windowCutoff = new Date(params.now.getTime() - windowMs);
    const lockUntil = new Date(params.now.getTime() + windowMs);
    const keys = this.buildKeys(params.accountIdentifierHash, params.ipAddress);

    let furthestLock: Date | null = null;

    for (const attemptKey of keys) {
      const id = randomUUID();
      // Atomic PostgreSQL UPSERT guarantees concurrent login requests cannot bypass count increments.
      const rows = await this.prisma.$queryRaw<AttemptRow[]>`
        INSERT INTO "auth_login_attempts" (
          "id",
          "attempt_key",
          "account_identifier_hash",
          "ip_address",
          "failed_count",
          "window_started_at",
          "locked_until",
          "updated_at"
        )
        VALUES (
          ${id}::uuid,
          ${attemptKey},
          ${params.accountIdentifierHash},
          ${params.ipAddress},
          1,
          ${params.now}::timestamptz,
          CASE WHEN 1 >= ${params.maxAttempts} THEN ${lockUntil}::timestamptz ELSE NULL::timestamptz END,
          ${params.now}::timestamptz
        )
        ON CONFLICT ("attempt_key") DO UPDATE SET
          "failed_count" = CASE
            WHEN "auth_login_attempts"."locked_until" IS NOT NULL AND "auth_login_attempts"."locked_until" > ${params.now}::timestamptz
              THEN "auth_login_attempts"."failed_count"
            WHEN "auth_login_attempts"."window_started_at" < ${windowCutoff}::timestamptz
              THEN 1
            ELSE "auth_login_attempts"."failed_count" + 1
          END,
          "window_started_at" = CASE
            WHEN "auth_login_attempts"."locked_until" IS NOT NULL AND "auth_login_attempts"."locked_until" > ${params.now}::timestamptz
              THEN "auth_login_attempts"."window_started_at"
            WHEN "auth_login_attempts"."window_started_at" < ${windowCutoff}::timestamptz
              THEN ${params.now}::timestamptz
            ELSE "auth_login_attempts"."window_started_at"
          END,
          "locked_until" = CASE
            WHEN "auth_login_attempts"."locked_until" IS NOT NULL AND "auth_login_attempts"."locked_until" > ${params.now}::timestamptz
              THEN "auth_login_attempts"."locked_until"
            WHEN (
              CASE
                WHEN "auth_login_attempts"."window_started_at" < ${windowCutoff}::timestamptz THEN 1
                ELSE "auth_login_attempts"."failed_count" + 1
              END
            ) >= ${params.maxAttempts}
              THEN ${lockUntil}::timestamptz
            ELSE NULL::timestamptz
          END,
          "updated_at" = ${params.now}::timestamptz
        RETURNING "failed_count" AS "failedCount", "locked_until" AS "lockedUntil"
      `;

      const row = rows[0];
      if (row?.lockedUntil && row.lockedUntil > params.now) {
        if (!furthestLock || row.lockedUntil > furthestLock) {
          furthestLock = row.lockedUntil;
        }
      }
    }

    if (furthestLock) {
      return {
        isLocked: true,
        lockedUntil: furthestLock,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((furthestLock.getTime() - params.now.getTime()) / 1000),
        ),
      };
    }

    return { isLocked: false, lockedUntil: null, retryAfterSeconds: 0 };
  }

  async resetAttempts(params: {
    accountIdentifierHash: string;
    ipAddress: string | null;
  }): Promise<void> {
    const keys = this.buildKeys(params.accountIdentifierHash, params.ipAddress);
    await this.prisma.authLoginAttempt.deleteMany({
      where: { attemptKey: { in: keys } },
    });
  }

  async purgeStaleAttempts(cutoffDate: Date): Promise<number> {
    const result = await this.prisma.authLoginAttempt.deleteMany({
      where: {
        updatedAt: { lt: cutoffDate },
        OR: [{ lockedUntil: null }, { lockedUntil: { lt: cutoffDate } }],
      },
    });
    return result.count;
  }

  private buildKeys(accountIdentifierHash: string, ipAddress: string | null): string[] {
    const keys = [`acct:${accountIdentifierHash}`];
    if (ipAddress) {
      const ipScopedHash = createHash('sha256')
        .update(`${accountIdentifierHash}:${ipAddress}`, 'utf8')
        .digest('hex');
      keys.push(`acct_ip:${ipScopedHash}`);
    }
    return keys;
  }
}
