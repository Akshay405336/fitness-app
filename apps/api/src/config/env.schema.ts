import { z } from 'zod';

/**
 * Parses environment booleans strictly so `"false"` or `"0"` are never
 * mistakenly treated as truthy.
 */
export function parseBooleanEnv(defaultValue: boolean) {
  return z.preprocess((value) => {
    if (value === undefined || value === null || value === '') {
      return defaultValue;
    }
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') {
        return true;
      }
      if (normalized === 'false' || normalized === '0') {
        return false;
      }
    }
    return value;
  }, z.boolean());
}

const optionalNonEmptyString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().min(1).optional(),
);

const durationStringSchema = z
  .string()
  .trim()
  .regex(
    /^\d+(ms|s|m|h|d)$/i,
    'Duration must be a positive integer followed by ms, s, m, h, or d (e.g. 15m, 7d).',
  );

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    APP_NAME: z.string().trim().min(1).default('Fitness Platform API'),
    APP_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    APP_HOST: z.string().trim().min(1).default('0.0.0.0'),
    API_PREFIX: z.string().trim().min(1).default('api/v1'),
    APP_TIMEZONE: z.string().trim().min(1).default('UTC'),

    DATABASE_URL: z
      .string({ error: 'DATABASE_URL is required' })
      .trim()
      .min(1, 'DATABASE_URL is required')
      .refine(
        (val) => val.startsWith('postgresql://') || val.startsWith('postgres://'),
        'DATABASE_URL must be a valid PostgreSQL connection URL',
      ),
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
    DATABASE_IDLE_TIMEOUT_MS: z.coerce.number().int().min(1000).default(30000),
    DATABASE_CONNECTION_TIMEOUT_MS: z.coerce.number().int().min(500).default(5000),

    CORS_ORIGINS: z.string().trim().min(1).default('http://localhost:3000'),
    TRUST_PROXY: parseBooleanEnv(false),
    BODY_SIZE_LIMIT: z.string().trim().min(1).default('1mb'),

    THROTTLE_TTL_MS: z.coerce.number().int().min(1000).default(60000),
    THROTTLE_LIMIT: z.coerce.number().int().min(1).default(100),

    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('debug'),
    LOG_PRETTY: parseBooleanEnv(true),

    SWAGGER_ENABLED: z.preprocess((value) => {
      if (value === undefined || value === null || value === '') {
        return undefined;
      }
      if (typeof value === 'boolean') {
        return value;
      }
      if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1') return true;
        if (normalized === 'false' || normalized === '0') return false;
      }
      return value;
    }, z.boolean().optional()),
    SWAGGER_PATH: z.string().trim().min(1).default('docs'),

    JWT_ENABLED: parseBooleanEnv(false),
    JWT_ACCESS_SECRET: optionalNonEmptyString,
    JWT_REFRESH_SECRET: optionalNonEmptyString,
    JWT_ACCESS_EXPIRES_IN: durationStringSchema.default('15m'),
    JWT_REFRESH_EXPIRES_IN: durationStringSchema.default('7d'),
    JWT_ISSUER: z.string().trim().min(1).default('fitness-platform'),
    JWT_AUDIENCE: z.string().trim().min(1).default('fitness-admin'),

    AUTH_MAX_LOGIN_ATTEMPTS: z.coerce.number().int().min(1).max(20).default(5),
    AUTH_LOGIN_LOCK_DURATION_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
    AUTH_SESSION_ABSOLUTE_LIFETIME_DAYS: z.coerce.number().int().min(1).max(365).default(30),
    AUTH_COOKIE_SECURE: parseBooleanEnv(false),
    AUTH_COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),

    // Provisioning credentials are optional during normal API runtime and strictly
    // validated when executing `pnpm db:seed`.
    SUPER_ADMIN_FIRST_NAME: optionalNonEmptyString,
    SUPER_ADMIN_LAST_NAME: optionalNonEmptyString,
    SUPER_ADMIN_EMAIL: optionalNonEmptyString,
    SUPER_ADMIN_PASSWORD: optionalNonEmptyString,

    ENCRYPTION_ENABLED: parseBooleanEnv(false),
    ENCRYPTION_KEY: optionalNonEmptyString,

    REDIS_ENABLED: parseBooleanEnv(false),
    REDIS_URL: optionalNonEmptyString,

    STORAGE_ENABLED: parseBooleanEnv(false),
    STORAGE_PROVIDER: z.enum(['s3', 'local']).default('s3'),
    STORAGE_LOCAL_DIR: z.string().trim().min(1).default('.storage'),
    AWS_REGION: optionalNonEmptyString,
    AWS_S3_BUCKET: optionalNonEmptyString,
    AWS_ACCESS_KEY_ID: optionalNonEmptyString,
    AWS_SECRET_ACCESS_KEY: optionalNonEmptyString,
    STORAGE_ENDPOINT: optionalNonEmptyString,
    STORAGE_PRESIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(30).max(86400).default(900),

    MAIL_ENABLED: parseBooleanEnv(false),
    SMTP_HOST: optionalNonEmptyString,
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_SECURE: parseBooleanEnv(false),
    SMTP_USER: optionalNonEmptyString,
    SMTP_PASSWORD: optionalNonEmptyString,
    MAIL_FROM: optionalNonEmptyString,
  })
  .superRefine((data, ctx) => {
    const origins = data.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
    if (origins.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CORS_ORIGINS'],
        message: 'CORS_ORIGINS must specify at least one origin.',
      });
    }
    if (data.NODE_ENV === 'production') {
      if (origins.includes('*')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['CORS_ORIGINS'],
          message: 'Wildcard (*) CORS origin is not allowed in production.',
        });
      }
      for (const origin of origins) {
        try {
          const parsed = new URL(origin);
          if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
            throw new Error('Invalid protocol');
          }
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['CORS_ORIGINS'],
            message: `Invalid CORS origin '${origin}' in production.`,
          });
        }
      }
      if (!data.AUTH_COOKIE_SECURE) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['AUTH_COOKIE_SECURE'],
          message: 'AUTH_COOKIE_SECURE must be true in production.',
        });
      }
    }

    if (data.AUTH_COOKIE_SAME_SITE === 'none' && !data.AUTH_COOKIE_SECURE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['AUTH_COOKIE_SECURE'],
        message: 'AUTH_COOKIE_SECURE must be true when AUTH_COOKIE_SAME_SITE=none.',
      });
    }

    if (data.JWT_ENABLED) {
      if (!data.JWT_ACCESS_SECRET || data.JWT_ACCESS_SECRET.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_ACCESS_SECRET'],
          message: 'JWT_ACCESS_SECRET must be at least 32 characters when JWT_ENABLED=true.',
        });
      }
      if (!data.JWT_REFRESH_SECRET || data.JWT_REFRESH_SECRET.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_REFRESH_SECRET must be at least 32 characters when JWT_ENABLED=true.',
        });
      }
      if (
        data.JWT_ACCESS_SECRET &&
        data.JWT_REFRESH_SECRET &&
        data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_REFRESH_SECRET must be distinct from JWT_ACCESS_SECRET.',
        });
      }
    }

    if (data.ENCRYPTION_ENABLED) {
      const hex64 = /^[0-9a-fA-F]{64}$/;
      if (!data.ENCRYPTION_KEY || !hex64.test(data.ENCRYPTION_KEY)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['ENCRYPTION_KEY'],
          message:
            'ENCRYPTION_KEY must be a 64-character hex string (32 bytes) when ENCRYPTION_ENABLED=true.',
        });
      }
    }

    if (data.REDIS_ENABLED) {
      if (
        !data.REDIS_URL ||
        (!data.REDIS_URL.startsWith('redis://') && !data.REDIS_URL.startsWith('rediss://'))
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['REDIS_URL'],
          message: 'A valid REDIS_URL (redis:// or rediss://) is required when REDIS_ENABLED=true.',
        });
      }
    }

    if (data.STORAGE_ENABLED && data.STORAGE_PROVIDER === 's3') {
      const requiredStorageFields = [
        ['AWS_REGION', data.AWS_REGION],
        ['AWS_S3_BUCKET', data.AWS_S3_BUCKET],
        ['AWS_ACCESS_KEY_ID', data.AWS_ACCESS_KEY_ID],
        ['AWS_SECRET_ACCESS_KEY', data.AWS_SECRET_ACCESS_KEY],
      ] as const;

      for (const [key, value] of requiredStorageFields) {
        if (!value) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [key],
            message: `${key} is required when STORAGE_ENABLED=true.`,
          });
        }
      }
    }

    if (data.MAIL_ENABLED) {
      if (!data.SMTP_HOST) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['SMTP_HOST'],
          message: 'SMTP_HOST is required when MAIL_ENABLED=true.',
        });
      }
      if (!data.MAIL_FROM) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MAIL_FROM'],
          message: 'MAIL_FROM is required when MAIL_ENABLED=true.',
        });
      }
    }
  });

export const superAdminSeedEnvSchema = z.object({
  SUPER_ADMIN_FIRST_NAME: z
    .string({ error: 'SUPER_ADMIN_FIRST_NAME is required for administrator seeding.' })
    .trim()
    .min(1, 'SUPER_ADMIN_FIRST_NAME is required')
    .max(100, 'SUPER_ADMIN_FIRST_NAME must be at most 100 characters'),
  SUPER_ADMIN_LAST_NAME: z
    .string({ error: 'SUPER_ADMIN_LAST_NAME is required for administrator seeding.' })
    .trim()
    .min(1, 'SUPER_ADMIN_LAST_NAME is required')
    .max(100, 'SUPER_ADMIN_LAST_NAME must be at most 100 characters'),
  SUPER_ADMIN_EMAIL: z
    .string({ error: 'SUPER_ADMIN_EMAIL is required for administrator seeding.' })
    .trim()
    .email('SUPER_ADMIN_EMAIL must be a valid email address')
    .max(255, 'SUPER_ADMIN_EMAIL must be at most 255 characters')
    .transform((email) => email.toLowerCase()),
  SUPER_ADMIN_PASSWORD: z
    .string({ error: 'SUPER_ADMIN_PASSWORD is required for administrator seeding.' })
    .min(12, 'SUPER_ADMIN_PASSWORD must be at least 12 characters long')
    .max(128, 'SUPER_ADMIN_PASSWORD must be at most 128 characters')
    .refine(
      (pw) => /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw),
      'SUPER_ADMIN_PASSWORD must include uppercase, lowercase, digit, and special character.',
    ),
});

export type EnvConfig = z.infer<typeof envSchema>;
export type SuperAdminSeedEnvConfig = z.infer<typeof superAdminSeedEnvSchema>;
