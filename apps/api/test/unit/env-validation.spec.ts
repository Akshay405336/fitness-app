import { validateEnv } from '@/config/env.validation';

const BASE_ENV: Record<string, unknown> = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/fitness_test',
};

describe('Environment validation', () => {
  it('parses string "false" booleans as false instead of truthy', () => {
    const parsed = validateEnv({
      ...BASE_ENV,
      TRUST_PROXY: 'false',
      LOG_PRETTY: 'false',
      SWAGGER_ENABLED: 'false',
      JWT_ENABLED: 'false',
      ENCRYPTION_ENABLED: 'false',
      REDIS_ENABLED: 'false',
      STORAGE_ENABLED: 'false',
      MAIL_ENABLED: 'false',
    });

    expect(parsed.TRUST_PROXY).toBe(false);
    expect(parsed.LOG_PRETTY).toBe(false);
    expect(parsed.SWAGGER_ENABLED).toBe(false);
    expect(parsed.JWT_ENABLED).toBe(false);
    expect(parsed.ENCRYPTION_ENABLED).toBe(false);
    expect(parsed.REDIS_ENABLED).toBe(false);
    expect(parsed.STORAGE_ENABLED).toBe(false);
    expect(parsed.MAIL_ENABLED).toBe(false);
  });

  it('starts cleanly when optional integrations are disabled without credentials', () => {
    const parsed = validateEnv({
      ...BASE_ENV,
      JWT_ENABLED: 'false',
      REDIS_ENABLED: 'false',
      STORAGE_ENABLED: 'false',
      MAIL_ENABLED: 'false',
    });

    expect(parsed.APP_PORT).toBe(4000);
    expect(parsed.API_PREFIX).toBe('api/v1');
  });

  it('fails when an optional integration is enabled without required secrets', () => {
    expect(() =>
      validateEnv({
        ...BASE_ENV,
        JWT_ENABLED: 'true',
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);

    expect(() =>
      validateEnv({
        ...BASE_ENV,
        REDIS_ENABLED: 'true',
      }),
    ).toThrow(/REDIS_URL/);

    expect(() =>
      validateEnv({
        ...BASE_ENV,
        ENCRYPTION_ENABLED: 'true',
        ENCRYPTION_KEY: 'too-short',
      }),
    ).toThrow(/ENCRYPTION_KEY/);
  });

  it('rejects wildcard CORS origin in production', () => {
    expect(() =>
      validateEnv({
        ...BASE_ENV,
        NODE_ENV: 'production',
        CORS_ORIGINS: '*',
      }),
    ).toThrow(/Wildcard/);
  });
});
