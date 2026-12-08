export const LOGIN_ATTEMPT_PORT = Symbol('LOGIN_ATTEMPT_PORT');

export interface LoginAttemptLockStatus {
  isLocked: boolean;
  lockedUntil: Date | null;
  retryAfterSeconds: number;
}

export interface LoginAttemptPort {
  checkLockStatus(params: {
    accountIdentifierHash: string;
    ipAddress: string | null;
    now: Date;
  }): Promise<LoginAttemptLockStatus>;

  recordFailedAttempt(params: {
    accountIdentifierHash: string;
    ipAddress: string | null;
    now: Date;
    maxAttempts: number;
    lockDurationMinutes: number;
  }): Promise<LoginAttemptLockStatus>;

  resetAttempts(params: { accountIdentifierHash: string; ipAddress: string | null }): Promise<void>;

  purgeStaleAttempts(cutoffDate: Date): Promise<number>;
}
