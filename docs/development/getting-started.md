# Getting Started

## Prerequisites

- **Node.js**: `>= 22.0.0` (verified on `v22.20.0`)
- **pnpm**: `10.28.2` (`corepack enable` recommended)
- **PostgreSQL**: 16+ (local service or Docker Compose)
- **Docker** (optional, for containerized PostgreSQL/Redis and production image builds)

## 1. Install Dependencies & Generate Prisma Client

```bash
pnpm install
pnpm db:generate
```

## 2. Configure Environment Files

```bash
cp apps/api/.env.example apps/api/.env
cp apps/admin-web/.env.example apps/admin-web/.env.local
```

Update `DATABASE_URL` in `apps/api/.env` to match your local PostgreSQL instance.

## 3. Start Local Infrastructure

Using Docker Compose:

```bash
pnpm infra:up
# Optional Redis profile:
docker compose --profile cache up -d
```

### Host vs. Container Networking

- **Browser to API**: `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1` (resolved by the user's browser).
- **Server-side Next.js to API (Docker Compose)**: `API_INTERNAL_URL=http://api:4000/api/v1` (resolved over the internal container network). When running directly on localhost, both use `http://localhost:4000/api/v1`.

## 4. Database Setup & Migrations

- Development migrations: `pnpm db:migrate`
- Production migration deployment: `pnpm db:deploy` (never use `prisma db push` in production)
- Prisma Studio: `pnpm db:studio`
- Seed check: `pnpm db:seed`

## 5. Run Applications

```bash
# Both API (port 4000) and Admin Web (port 3000)
pnpm dev

# Individually
pnpm dev:api
pnpm dev:admin
```

## 6. Available Root Scripts

- `pnpm dev` / `pnpm dev:api` / `pnpm dev:admin`: Development servers
- `pnpm build`: Build `@fitness/contracts`, `@fitness/api`, and `@fitness/admin-web`
- `pnpm lint` / `pnpm lint:fix`: Run ESLint across all packages
- `pnpm format` / `pnpm format:check`: Format or verify with Prettier
- `pnpm typecheck`: Type-check all packages and apps
- `pnpm test`: Run unit and integration tests (`vitest` + `jest`)
- `pnpm test:e2e`: Run NestJS Supertest e2e suite
- `pnpm check`: Run `format:check`, `lint`, `typecheck`, and `test`

## Troubleshooting

- **`argon2` or `esbuild` binary error**: Ensure `pnpm install` ran with `onlyBuiltDependencies` enabled in root `package.json` (or run `pnpm rebuild`).
- **`Invalid environment configuration: DATABASE_URL`**: Ensure `apps/api/.env` exists and defines a valid `postgresql://` connection string.
