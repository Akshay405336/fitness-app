import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import {
  type AuthAuditEventType,
  type AuthAuditOutcome,
} from '@/modules/auth/domain/enums/admin-auth.enums';

export const AUTH_AUDIT_LOG_PORT = Symbol('AUTH_AUDIT_LOG_PORT');

export interface AuthAuditLogEntry {
  adminUserId?: string | null;
  sessionId?: string | null;
  eventType: AuthAuditEventType;
  outcome: AuthAuditOutcome;
  requestId?: string | null;
  ipAddress?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface AuthAuditLogPort {
  record(entry: AuthAuditLogEntry, tx?: DomainTransactionContext): Promise<void>;
}
