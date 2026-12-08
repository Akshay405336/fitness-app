# ADR 0001: Phase 1 Core Foundation Decisions

- **Date**: 2026-12-07
- **Status**: Accepted

## Context

Phase 1 establishes a maintainable, production-oriented monorepo for the Fitness Management Platform (`apps/api`, `apps/admin-web`, and shared packages) without implementing authentication or fitness business modules yet.

## Decisions

1. **NestJS 11 (`^11.2.12`) with `nestjs-zod` v5 (`^5.6.0`) and `zod` v4 (`^4.3.6`)**:
   Selected NestJS 11 instead of NestJS 12 because `nestjs-zod@5.6.0` (the unified Zod validation + OpenAPI pipeline) declares peer compatibility with `@nestjs/common@^11.0.0` and `@nestjs/swagger@^11.0.0`.
2. **Prisma 7 (`7.10.1`) with `@prisma/adapter-pg`**:
   Configured `prisma.config.ts`, `prisma-client` generator (`moduleFormat = "cjs"`), and `PrismaPg` with `pg.Pool` instead of legacy `schema.prisma` URL configuration or `7.x`/`8.0-rc`.
3. **Simple `pnpm` workspace orchestration**:
   Used `pnpm` workspace filters (`pnpm -r`, `--filter`) rather than Turborepo to avoid unnecessary tooling complexity in Phase 1.
4. **ESLint-enforced DDD & Frontend Module Boundaries**:
   Configured `no-restricted-imports` in `@fitness/eslint-config/nestjs` and `@fitness/eslint-config/nextjs` so architectural violations fail lint immediately.
5. **Tailwind CSS v4 CSS-first + shadcn/ui**:
   Used `@tailwindcss/postcss` and semantic CSS variables in `globals.css` (`@theme inline`) without legacy `tailwind.config.js`.
6. **CommonJS build target for `@fitness/contracts`**:
   Compiled `@fitness/contracts` to CommonJS with `.d.ts` declarations so NestJS (`CommonJS`), Jest (`CommonJS`), Next.js 16 (`Turbopack`), and Vitest all consume shared Zod contracts seamlessly.
