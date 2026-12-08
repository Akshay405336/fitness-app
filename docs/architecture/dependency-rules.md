# Dependency Rules

Architecture boundaries are enforced by ESLint (`packages/eslint-config/nestjs.mjs` and `packages/eslint-config/nextjs.mjs`).

## Backend (`apps/api`)

| Layer                                                                    | Allowed Imports                                                               | Forbidden Imports                                                                   |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **Domain** (`common/domain`, `modules/*/domain`)                         | Pure TypeScript, other domain primitives                                      | `@nestjs/*`, `@prisma/*`, `prisma`, `application`, `infrastructure`, `presentation` |
| **Application** (`common/application`, `modules/*/application`)          | Domain layer, NestJS CQRS/DI decorators, `@fitness/contracts`                 | `@prisma/*`, `prisma`, `infrastructure`, `presentation`                             |
| **Infrastructure** (`common/infrastructure`, `modules/*/infrastructure`) | Domain, Application ports, Config, Prisma, External SDKs                      | `presentation`                                                                      |
| **Presentation** (`common/presentation`, `modules/*/presentation`)       | Application commands/queries/ports, `@fitness/contracts`, NestJS HTTP/Swagger | `@prisma/*`, `prisma`, `infrastructure`                                             |

## Shared Packages

- `@fitness/contracts` may import `zod` only. It must **never** import NestJS, Prisma, React, or backend domain entities.

## Frontend (`apps/admin-web`)

- `src/app/**` may import `src/features/**` and `src/components/**`.
- `src/features/**` may import `src/components/**`, `src/lib/**`, and `@fitness/contracts`.
- `src/components/**` must **never** import `src/features/**`.
- `src/lib/**` must **never** import `src/features/**` or `src/components/**`.
