# Fitness Management Platform

Production-ready monorepo foundation for the **Fitness Management Platform**, built with **NestJS 11**, **Prisma 7**, **PostgreSQL**, **Next.js 16**, **Tailwind CSS v4**, and **shadcn/ui**.

## Workspace Structure

```text
fitness-platform/
├── apps/
│   ├── api/                 # NestJS REST API (DDD + Clean Architecture + CQRS)
│   └── admin-web/           # Next.js App Router Admin Console
├── packages/
│   ├── contracts/           # Shared transport-level Zod schemas & API types
│   ├── eslint-config/       # Shared ESLint flat configs with boundary rules
│   ├── prettier-config/     # Shared Prettier formatting rules
│   └── typescript-config/   # Shared strict TypeScript presets
├── docs/                    # Architecture, development, and ADR documentation
├── infrastructure/docker/   # Local PostgreSQL initialization scripts
└── .github/workflows/       # GitHub Actions CI pipeline
```

## Quick Start

1. Copy environment templates:
   - `apps/api/.env.example` -> `apps/api/.env`
   - `apps/admin-web/.env.example` -> `apps/admin-web/.env.local`
2. Install dependencies and generate the Prisma client:
   ```bash
   pnpm install
   pnpm db:generate
   ```
3. Start PostgreSQL (via Docker Compose or local PostgreSQL):
   ```bash
   pnpm infra:up
   ```
4. Start both applications:
   ```bash
   pnpm dev
   ```

## Key URLs (Development)

- **Admin Web Preview**: `http://localhost:3000/dashboard`
- **Backend API Base**: `http://localhost:4000/api/v1`
- **Swagger OpenAPI Docs**: `http://localhost:4000/api/v1/docs`
- **Health Liveness**: `http://localhost:4000/api/v1/health/live`
- **Health Readiness**: `http://localhost:4000/api/v1/health/ready`

## Documentation

- [Getting Started](docs/development/getting-started.md)
- [Environment Variables](docs/development/environment-variables.md)
- [Coding Standards](docs/development/coding-standards.md)
- [Backend Architecture](docs/architecture/backend-architecture.md)
- [Frontend Architecture](docs/architecture/frontend-architecture.md)
- [Dependency Rules](docs/architecture/dependency-rules.md)
- [Module Development Guide](docs/architecture/module-development-guide.md)
- [Architecture Decision Records](docs/decisions/0001-phase-1-architecture-decisions.md)
