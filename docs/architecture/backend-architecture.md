# Backend Architecture

The `apps/api` backend follows **Domain-Driven Design (DDD)**, **Clean Architecture**, and **CQRS** using NestJS 11, Zod, Prisma 7, and PostgreSQL.

## System Overview

- **Strict Layering**: Every business module is organized into `domain`, `application`, `infrastructure`, and `presentation`.
- **CQRS Use Cases**: Write operations are discrete `commands/<action>/` folders (`*.command.ts`, `*.handler.ts`, `*.result.ts`); read operations are discrete `queries/<query>/` folders. There is no monolithic CRUD service.
- **Ports & Adapters**: External concerns (hashing, JWT, TOTP, AES-256-GCM encryption, S3 storage, SMTP mail, Redis cache, HTTP client, database transactions, request context) live behind application ports bound via `INJECTION_TOKENS`.
- **Validation & OpenAPI**: Request DTOs use `nestjs-zod` + `@fitness/contracts`, with `cleanupOpenApiDoc` producing accurate OpenAPI 3 schemas.

## DDD Dependency Direction

```mermaid
flowchart LR
  P[Presentation Layer] --> A[Application Layer]
  I[Infrastructure Layer] --> A
  I --> D[Domain Layer]
  A --> D
  P -. "DTOs / Schemas" .-> C["@fitness/contracts"]
```

## API Request Lifecycle

```mermaid
sequenceDiagram
  participant Client
  participant Middleware as RequestIdMiddleware
  participant Guard as ThrottlerGuard
  participant Pipe as AppZodValidationPipe
  participant Controller
  participant Bus as CQRS QueryBus / CommandBus
  participant Handler
  participant Interceptor as ResponseEnvelopeInterceptor
  participant Filter as GlobalExceptionFilter

  Client->>Middleware: HTTP Request
  Middleware->>Guard: Attach X-Request-Id + AsyncLocalStorage context
  Guard->>Pipe: Check rate limits
  Pipe->>Controller: Validate body / query / params with Zod
  Controller->>Bus: Dispatch Command or Query
  Bus->>Handler: Execute use case
  alt Success
    Handler-->>Interceptor: Typed Result
    Interceptor-->>Client: Standardized ApiResponse / PaginatedResponse
  else Failure
    Handler-->>Filter: Domain / Application / Zod / Unknown Exception
    Filter-->>Client: Standardized ApiErrorResponse with requestId
  end
```

## Database Infrastructure

```mermaid
flowchart TD
  App[Module Handler] --> TxPort[TransactionPort]
  App --> RepoPort[Domain Repository Port]
  TxPort -. implemented by .-> TxService[TransactionService]
  RepoPort -. implemented by .-> PrismaRepo[Prisma Repository + Mapper]
  TxService --> PrismaService
  PrismaRepo --> PrismaService
  PrismaService --> Adapter["@prisma/adapter-pg + pg.Pool"]
  Adapter --> Postgres[(PostgreSQL)]
```

### Timestamps & Calendar Dates

- All database timestamps (`createdAt`, `updatedAt`, session instants) are stored in **UTC**.
- Future **calendar-based nutrition records** must store explicit user-local calendar dates (`YYYY-MM-DD` / `@db.Date`) alongside the user's IANA timezone identifier so date-wise meal totals never shift across midnight UTC boundaries.

### Connection Pooling

- `PrismaService` configures a `pg.Pool` via `DATABASE_POOL_MAX`, `DATABASE_IDLE_TIMEOUT_MS`, and `DATABASE_CONNECTION_TIMEOUT_MS`.
- Graceful shutdown hooks (`app.enableShutdownHooks()` + `onModuleDestroy`) disconnect Prisma and close the pool cleanly.

## Reusable Security & External Adapters

| Capability           | Port                 | Adapter                       | Notes                                              |
| -------------------- | -------------------- | ----------------------------- | -------------------------------------------------- |
| Password hashing     | `PasswordHasherPort` | `Argon2PasswordHasherService` | Argon2id (`memoryCost: 65536`, `timeCost: 3`)      |
| Symmetric encryption | `EncryptionPort`     | `EncryptionService`           | AES-256-GCM with 12-byte random IV + auth tag      |
| Token signing        | `TokenSignerPort`    | `JwtTokenService`             | HS256 allowlist, issuer, audience, purpose check   |
| TOTP MFA             | `TotpPort`           | `TotpService`                 | `otpauth` 20-byte secret, bounded window (`<= 2`)  |
| Object storage       | `StoragePort`        | `S3StorageProvider`           | Private by default, presigned upload/download URLs |
| Email delivery       | `MailPort`           | `SmtpMailProvider`            | Nodemailer SMTP transport                          |
| Cache                | `CachePort`          | `RedisCacheProvider`          | Optional `ioredis`; fails explicitly when disabled |

## Phase 2: Administrator Authentication Architecture

### Authentication Module (`apps/api/src/modules/auth/`)

- **Domain**: `AdminUserEntity`, `AdminAuthSessionEntity`, `AdminRefreshTokenEntity`, `EmailVo`, `PasswordHashVo`, `TokenFingerprintVo`, and domain repository interfaces (`ADMIN_USER_REPOSITORY`, `AUTH_SESSION_REPOSITORY`, `REFRESH_TOKEN_REPOSITORY`).
- **Application (CQRS)**:
  - Commands: `ProvisionSuperAdminCommand`, `LoginCommand`, `RefreshTokenCommand`, `LogoutCommand`, `LogoutAllCommand`, `RevokeSessionCommand`.
  - Queries: `GetCurrentAdminQuery`, `ListSessionsQuery`.
  - Ports: `AuthTokenPort`, `AuthAuditLogPort`, `LoginAttemptPort`.
- **Concurrency & Replay Protection**:
  - **Super Admin Seeding**: Acquires a PostgreSQL transaction advisory lock (`pg_advisory_xact_lock`) and relies on partial unique index `uq_single_active_env_seed_super_admin` to guarantee at most one active `ENV_SEED` Super Admin.
  - **Refresh Token Rotation**: Uses `SELECT ... FOR UPDATE` row-level locking on `admin_refresh_tokens` inside a PostgreSQL transaction. Failure outcomes return cleanly from the transaction callback so session revocation and `TOKEN_REUSE_DETECTED` audit logs commit before throwing `401`.
  - **Login Throttling**: Combines NestJS `ThrottlerGuard` (IP-level) with atomic PostgreSQL `INSERT ... ON CONFLICT DO UPDATE` counters (`auth_login_attempts`) keyed by `acct:<sha256(email)>` and `acct_ip:<sha256(email:ip)>`.
- **Session & Token Retention / Cleanup Strategy**:
  - Expired or revoked sessions and login attempt rows can be purged periodically via `AuthSessionRepository.purgeExpiredBefore`, `RefreshTokenRepository.purgeExpiredBefore`, and `LoginAttemptPort.purgeStaleAttempts`.
  - Refresh token history for active or recently revoked sessions should be retained until after `absoluteExpiresAt` (e.g. 30+ days) so token reuse detection remains effective.
