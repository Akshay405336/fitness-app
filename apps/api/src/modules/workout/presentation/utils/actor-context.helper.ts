import { type Request } from 'express';

import { type RequestContextPort } from '@/common/application/ports/request-context.port';
import { REQUEST_ID_HEADER } from '@/common/presentation/middleware/request-id.middleware';
import { type AuthenticatedAdmin } from '@/modules/auth/presentation/types/authenticated-admin.type';
import { type AuditActorContext } from '@/modules/workout/application/services/master-data-helpers';

export function buildAuditActorContext(
  admin: AuthenticatedAdmin,
  req: Request,
  requestContext?: RequestContextPort,
): AuditActorContext {
  const headerRequestId = req.header(REQUEST_ID_HEADER);
  return {
    adminUserId: admin.id,
    requestId: requestContext?.getRequestId() ?? headerRequestId ?? null,
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  };
}
