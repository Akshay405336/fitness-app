import {
  adminLoginRequestSchema,
  adminRefreshRequestSchema,
  revokeSessionParamsSchema,
} from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class AdminLoginRequestDto extends createZodDto(adminLoginRequestSchema) {}

export class AdminRefreshRequestDto extends createZodDto(adminRefreshRequestSchema) {}

export class AdminLogoutRequestDto extends createZodDto(
  z
    .object({ refreshToken: z.string().min(1).optional() })
    .optional()
    .default({}),
) {}

export class RevokeSessionParamsDto extends createZodDto(revokeSessionParamsSchema) {}
