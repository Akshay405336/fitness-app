import { z } from 'zod';

export const AUTH_ERROR_CODES = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  AUTHENTICATION_REQUIRED: 'AUTHENTICATION_REQUIRED',
  ACCESS_TOKEN_EXPIRED: 'ACCESS_TOKEN_EXPIRED',
  INVALID_ACCESS_TOKEN: 'INVALID_ACCESS_TOKEN',
  INVALID_REFRESH_TOKEN: 'INVALID_REFRESH_TOKEN',
  REFRESH_TOKEN_EXPIRED: 'REFRESH_TOKEN_EXPIRED',
  SESSION_REVOKED: 'SESSION_REVOKED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  TOKEN_REUSE_DETECTED: 'TOKEN_REUSE_DETECTED',
  TOO_MANY_LOGIN_ATTEMPTS: 'TOO_MANY_LOGIN_ATTEMPTS',
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[keyof typeof AUTH_ERROR_CODES];

export const adminRoleSchema = z.enum(['SUPER_ADMIN']);
export type AdminRoleDto = z.infer<typeof adminRoleSchema>;

export const adminStatusSchema = z.enum(['ACTIVE', 'INACTIVE']);
export type AdminStatusDto = z.infer<typeof adminStatusSchema>;

export const adminLoginRequestSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(255),
  password: z.string().min(1, 'Password is required.').max(128),
});

export type AdminLoginRequest = z.infer<typeof adminLoginRequestSchema>;

export const adminProfileSchema = z.object({
  id: z.string().uuid(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  role: adminRoleSchema,
  status: adminStatusSchema,
  lastLoginAt: z.string().datetime().nullable(),
  passwordChangedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});

export type AdminProfile = z.infer<typeof adminProfileSchema>;

export const adminPublicAuthResponseSchema = z.object({
  admin: adminProfileSchema,
  sessionId: z.string().uuid(),
});

export type AdminPublicAuthResponse = z.infer<typeof adminPublicAuthResponseSchema>;

export const adminTokenPairResponseSchema = z.object({
  admin: adminProfileSchema,
  sessionId: z.string().uuid(),
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  accessTokenExpiresAt: z.string().datetime(),
  refreshTokenExpiresAt: z.string().datetime(),
});

export type AdminTokenPairResponse = z.infer<typeof adminTokenPairResponseSchema>;

export const adminRefreshRequestSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});

export type AdminRefreshRequest = z.infer<typeof adminRefreshRequestSchema>;

export const adminSessionItemSchema = z.object({
  id: z.string().uuid(),
  deviceName: z.string().nullable(),
  browser: z.string().nullable(),
  os: z.string().nullable(),
  createdAt: z.string().datetime(),
  lastUsedAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  isCurrent: z.boolean(),
});

export type AdminSessionItem = z.infer<typeof adminSessionItemSchema>;

export const adminSessionsListResponseSchema = z.object({
  sessions: z.array(adminSessionItemSchema),
});

export type AdminSessionsListResponse = z.infer<typeof adminSessionsListResponseSchema>;

export const revokeSessionParamsSchema = z.object({
  id: z.string().uuid('Invalid session identifier.'),
});

export type RevokeSessionParams = z.infer<typeof revokeSessionParamsSchema>;
