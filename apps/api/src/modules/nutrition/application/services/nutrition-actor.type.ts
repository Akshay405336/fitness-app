export interface NutritionAuditActorContext {
  adminUserId: string;
  requestId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
}
