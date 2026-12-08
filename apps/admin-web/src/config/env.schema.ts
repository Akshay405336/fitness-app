import { z } from 'zod';

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).default('Fitness Platform'),
  NEXT_PUBLIC_API_BASE_URL: z.string().trim().url().default('http://localhost:4000/api/v1'),
  NEXT_PUBLIC_ENABLE_DEV_PREVIEW: z
    .enum(['true', 'false', '1', '0', ''])
    .optional()
    .transform((value) => value === 'true' || value === '1'),
});

const serverEnvSchema = z.object({
  API_INTERNAL_URL: z.string().trim().url().optional(),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export function getPublicEnv() {
  return publicEnvSchema.parse({
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_ENABLE_DEV_PREVIEW: process.env.NEXT_PUBLIC_ENABLE_DEV_PREVIEW,
  });
}

export function getServerEnv() {
  if (typeof window !== 'undefined') {
    throw new Error('getServerEnv() must only be called on the server.');
  }
  return serverEnvSchema.parse({
    API_INTERNAL_URL: process.env.API_INTERNAL_URL,
    NODE_ENV: process.env.NODE_ENV,
  });
}
