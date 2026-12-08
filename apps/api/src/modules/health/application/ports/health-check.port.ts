import { type ReadinessResponse } from '@fitness/contracts';

export const HEALTH_CHECK_PORT = Symbol('HEALTH_CHECK_PORT');

export interface HealthCheckPort {
  checkReadiness(): Promise<ReadinessResponse>;
}
