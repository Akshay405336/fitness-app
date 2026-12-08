import { getPublicEnv } from './env.schema';

const publicEnv = getPublicEnv();

export const appConfig = {
  name: publicEnv.NEXT_PUBLIC_APP_NAME,
  apiBaseUrl: publicEnv.NEXT_PUBLIC_API_BASE_URL,
  isDevPreviewEnabled:
    process.env.NODE_ENV !== 'production' || publicEnv.NEXT_PUBLIC_ENABLE_DEV_PREVIEW,
  description: 'Fitness Management Platform Administration Console',
} as const;
