# Environment Variables

## Backend (`apps/api/.env`)

| Variable                         | Required | Default                       | Description                                                                                                                 |
| -------------------------------- | -------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                       | Yes      | `development`                 | `development`, `test`, or `production`                                                                                      |
| `APP_NAME`                       | No       | `Fitness Platform API`        | Service display name                                                                                                        |
| `APP_PORT`                       | No       | `4000`                        | HTTP listen port                                                                                                            |
| `APP_HOST`                       | No       | `0.0.0.0`                     | HTTP bind host                                                                                                              |
| `API_PREFIX`                     | No       | `api/v1`                      | Global API route prefix                                                                                                     |
| `APP_TIMEZONE`                   | No       | `UTC`                         | Runtime timezone                                                                                                            |
| `DATABASE_URL`                   | Yes      | —                             | PostgreSQL connection string (`postgresql://...`)                                                                           |
| `DATABASE_POOL_MAX`              | No       | `10`                          | Maximum `pg.Pool` connections                                                                                               |
| `DATABASE_IDLE_TIMEOUT_MS`       | No       | `30000`                       | Pool idle timeout in ms                                                                                                     |
| `DATABASE_CONNECTION_TIMEOUT_MS` | No       | `5000`                        | Pool connection timeout in ms                                                                                               |
| `CORS_ORIGINS`                   | No       | `http://localhost:3000`       | Comma-separated CORS allowlist (`*` blocked in production)                                                                  |
| `TRUST_PROXY`                    | No       | `false`                       | Enable Express `trust proxy` behind a reverse proxy                                                                         |
| `BODY_SIZE_LIMIT`                | No       | `1mb`                         | Request payload size limit                                                                                                  |
| `THROTTLE_TTL_MS`                | No       | `60000`                       | Rate limiter window in ms                                                                                                   |
| `THROTTLE_LIMIT`                 | No       | `100`                         | Max requests per window                                                                                                     |
| `LOG_LEVEL`                      | No       | `debug`                       | Pino log level                                                                                                              |
| `LOG_PRETTY`                     | No       | `true`                        | Pretty-print logs in development (`false` in production)                                                                    |
| `SWAGGER_ENABLED`                | No       | `true` (dev) / `false` (prod) | Toggle Swagger OpenAPI UI                                                                                                   |
| `SWAGGER_PATH`                   | No       | `docs`                        | Swagger mount path under `API_PREFIX`                                                                                       |
| `JWT_ENABLED`                    | No       | `false`                       | Enable JWT signing/verification (`JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` min 32 chars required when `true`)              |
| `ENCRYPTION_ENABLED`             | No       | `false`                       | Enable AES-256-GCM encryption (`ENCRYPTION_KEY` 64-char hex required when `true`)                                           |
| `REDIS_ENABLED`                  | No       | `false`                       | Enable Redis cache (`REDIS_URL` required when `true`)                                                                       |
| `STORAGE_ENABLED`                | No       | `false`                       | Enable S3 object storage (`AWS_REGION`, `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` required when `true`) |
| `MAIL_ENABLED`                   | No       | `false`                       | Enable SMTP email (`SMTP_HOST`, `MAIL_FROM` required when `true`)                                                           |

## Frontend (`apps/admin-web/.env.local`)

| Variable                         | Scope       | Default                        | Description                                                      |
| -------------------------------- | ----------- | ------------------------------ | ---------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_NAME`           | Public      | `Fitness Platform`             | Admin UI title                                                   |
| `NEXT_PUBLIC_API_BASE_URL`       | Public      | `http://localhost:4000/api/v1` | Browser-accessible API base URL                                  |
| `NEXT_PUBLIC_ENABLE_DEV_PREVIEW` | Public      | `true` (in `.env.example`)     | Informational flag; production builds always lock preview routes |
| `API_INTERNAL_URL`               | Server-only | `http://localhost:4000/api/v1` | Server-side internal API URL (never bundled to client)           |

### Phase 2 Authentication & Provisioning Variables (`apps/api/.env`)

| Variable                              | Required                      | Default            | Description                                                                  |
| ------------------------------------- | ----------------------------- | ------------------ | ---------------------------------------------------------------------------- |
| `JWT_ENABLED`                         | Yes (Phase 2)                 | `true`             | Enables JWT signing and verification                                         |
| `JWT_ACCESS_SECRET`                   | Yes (when `JWT_ENABLED=true`) | —                  | Minimum 32-char access token signing secret (distinct from refresh secret)   |
| `JWT_REFRESH_SECRET`                  | Yes (when `JWT_ENABLED=true`) | —                  | Minimum 32-char refresh token signing secret (distinct from access secret)   |
| `JWT_ACCESS_EXPIRES_IN`               | No                            | `15m`              | Access token TTL                                                             |
| `JWT_REFRESH_EXPIRES_IN`              | No                            | `7d`               | Rolling refresh token TTL                                                    |
| `JWT_ISSUER`                          | No                            | `fitness-platform` | JWT `iss` claim                                                              |
| `JWT_AUDIENCE`                        | No                            | `fitness-admin`    | JWT `aud` claim                                                              |
| `AUTH_MAX_LOGIN_ATTEMPTS`             | No                            | `5`                | Failed attempts before temporary lock                                        |
| `AUTH_LOGIN_LOCK_DURATION_MINUTES`    | No                            | `15`               | Temporary account/IP lock window                                             |
| `AUTH_SESSION_ABSOLUTE_LIFETIME_DAYS` | No                            | `30`               | Maximum absolute session lifetime regardless of refreshes                    |
| `AUTH_COOKIE_SECURE`                  | Yes in prod                   | `false`            | Must be `true` when `NODE_ENV=production`                                    |
| `AUTH_COOKIE_SAME_SITE`               | No                            | `lax`              | Cookie `SameSite` attribute (`lax`, `strict`, `none`)                        |
| `SUPER_ADMIN_FIRST_NAME`              | Seed only                     | —                  | Required only when executing `pnpm db:seed`                                  |
| `SUPER_ADMIN_LAST_NAME`               | Seed only                     | —                  | Required only when executing `pnpm db:seed`                                  |
| `SUPER_ADMIN_EMAIL`                   | Seed only                     | —                  | Required only when executing `pnpm db:seed`                                  |
| `SUPER_ADMIN_PASSWORD`                | Seed only                     | —                  | Required only when executing `pnpm db:seed` (min 12 chars, mixed complexity) |
