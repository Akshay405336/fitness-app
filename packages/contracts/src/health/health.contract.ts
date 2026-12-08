import { z } from 'zod';

export const healthIndicatorStatusSchema = z.enum(['up', 'down']);
export type HealthIndicatorStatus = z.infer<typeof healthIndicatorStatusSchema>;

export const healthStatusSchema = z.enum(['ok', 'error', 'shutting_down']);
export type HealthStatus = z.infer<typeof healthStatusSchema>;

export const healthIndicatorDetailSchema = z.object({
  status: healthIndicatorStatusSchema,
  message: z.string().optional(),
});

export type HealthIndicatorDetail = z.infer<typeof healthIndicatorDetailSchema>;

export const livenessResponseSchema = z.object({
  status: z.enum(['ok', 'error']),
  service: z.string(),
  timestamp: z.string(),
  uptimeSeconds: z.number(),
});

export type LivenessResponse = z.infer<typeof livenessResponseSchema>;

export const readinessResponseSchema = z.object({
  status: healthStatusSchema,
  info: z.record(z.string(), healthIndicatorDetailSchema).optional(),
  error: z.record(z.string(), healthIndicatorDetailSchema).optional(),
  details: z.record(z.string(), healthIndicatorDetailSchema),
});

export type ReadinessResponse = z.infer<typeof readinessResponseSchema>;
