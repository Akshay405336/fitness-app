import {
  adminProfileSchema,
  adminSessionsListResponseSchema,
  adminTokenPairResponseSchema,
} from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class AdminProfileResponseDto extends createZodDto(adminProfileSchema) {}

export class AdminTokenPairResponseDto extends createZodDto(adminTokenPairResponseSchema) {}

export class AdminSessionsListResponseDto extends createZodDto(adminSessionsListResponseSchema) {}

export class LogoutResponseDto extends createZodDto(
  z.object({
    loggedOut: z.boolean(),
  }),
) {}

export class LogoutAllResponseDto extends createZodDto(
  z.object({
    revokedSessions: z.number().int().min(0),
  }),
) {}

export class RevokeSessionResponseDto extends createZodDto(
  z.object({
    revokedSessionId: z.string().uuid(),
  }),
) {}
