import * as fs from 'node:fs';
import * as path from 'node:path';

import * as dotenv from 'dotenv';

function resolveIsolatedTestDatabaseUrl(): string {
  if (process.env['TEST_DATABASE_URL']) {
    return process.env['TEST_DATABASE_URL'];
  }

  const envPath = path.resolve(__dirname, '..', '.env');
  if (fs.existsSync(envPath)) {
    const parsed = dotenv.parse(fs.readFileSync(envPath, 'utf8'));
    if (parsed['DATABASE_URL']) {
      const url = new URL(parsed['DATABASE_URL']);
      url.pathname = '/fitness_app_test';
      return url.toString();
    }
  }

  return (
    process.env['DATABASE_URL'] ??
    'postgresql://postgres:postgres@localhost:5432/fitness_app_test?schema=public'
  );
}

const resolvedDbUrl = resolveIsolatedTestDatabaseUrl();
if (new URL(resolvedDbUrl).pathname === '/fitness-app') {
  throw new Error(
    'Safety guard: tests must never run against the fitness-app development database.',
  );
}

process.env['NODE_ENV'] = 'test';
process.env['DATABASE_URL'] = resolvedDbUrl;
process.env['LOG_LEVEL'] = 'silent';
process.env['LOG_PRETTY'] = 'false';
process.env['JWT_ENABLED'] = 'true';
process.env['JWT_ACCESS_SECRET'] =
  process.env['JWT_ACCESS_SECRET'] || 'test-access-secret-minimum-thirty-two-characters-long-123';
process.env['JWT_REFRESH_SECRET'] =
  process.env['JWT_REFRESH_SECRET'] || 'test-refresh-secret-minimum-thirty-two-characters-long-456';
process.env['JWT_ISSUER'] = 'fitness-platform';
process.env['JWT_AUDIENCE'] = 'fitness-admin';
