import { type Request } from 'express';

import { type RequestContextPort } from '@/common/application/ports/request-context.port';
import { REQUEST_ID_HEADER } from '@/common/presentation/middleware/request-id.middleware';
import { type AuthenticatedAdmin } from '@/modules/auth/presentation/types/authenticated-admin.type';
import { type NutritionAuditActorContext } from '@/modules/nutrition/application/services/nutrition-actor.type';

export function buildNutritionAuditActorContext(
  admin: AuthenticatedAdmin,
  req: Request,
  requestContext?: RequestContextPort,
): NutritionAuditActorContext {
  const headerRequestId = req.header(REQUEST_ID_HEADER);
  return {
    adminUserId: admin.id,
    requestId: requestContext?.getRequestId() ?? headerRequestId ?? null,
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  };
}
