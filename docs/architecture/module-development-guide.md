# Module Development Guide

Follow this 20-step checklist when implementing every new business module (starting with Phase 2 Authentication).

1. **Define domain invariants**: Document business rules, state transitions, and validation constraints.
2. **Define entities and value objects**: Place under `apps/api/src/modules/<module>/domain/entities/` and `value-objects/` using `Entity`, `AggregateRoot`, and `ValueObject`.
3. **Define repository ports**: Declare abstract repository interfaces and injection symbols under `domain/repositories/`.
4. **Define application commands and queries**: Create one folder per operation under `application/commands/<action>/` or `application/queries/<query>/`.
5. **Implement handlers and results**: Write `*.command.ts` / `*.query.ts`, `*.handler.ts`, and `*.result.ts` returning explicitly typed results.
6. **Implement Prisma schema and migrations**: Add normalized models to `apps/api/prisma/schema.prisma`, run `pnpm db:migrate` and `pnpm db:generate`.
7. **Implement persistence mappers**: Create `infrastructure/persistence/mappers/<entity>.mapper.ts` to translate between Prisma records and domain entities.
8. **Implement repositories**: Create `infrastructure/persistence/repositories/prisma-<entity>.repository.ts`, mapping Prisma failures with `mapPrismaError`.
9. **Implement request and response DTOs**: Define transport schemas in `@fitness/contracts` and wrap with `createZodDto` in `presentation/dto/`.
10. **Implement controllers**: Keep controllers thin—validate DTOs, dispatch via `CommandBus`/`QueryBus`, and document with Swagger decorators.
11. **Register dependency injection**: Bind repository/port tokens to implementations in `<module>.module.ts`.
12. **Generate OpenAPI documentation**: Verify Swagger schemas at `/api/v1/docs` and `/api/v1/docs-json`.
13. **Implement frontend API functions**: Create `apps/admin-web/src/features/<feature>/api/<feature>.api.ts` using `apiClient`.
14. **Implement feature schemas and types**: Reuse `@fitness/contracts` schemas and add UI-specific form schemas under `features/<feature>/schemas/`.
15. **Implement query and mutation hooks**: Add TanStack Query hooks under `features/<feature>/hooks/` using `queryKeys`.
16. **Implement feature components**: Build tables, filters, and forms under `features/<feature>/components/` using shared `components/data-table` and `components/forms`.
17. **Implement feature pages**: Compose screens under `features/<feature>/components/` or `pages/` and expose via thin `src/app/` routes.
18. **Add routes and navigation**: Register paths in `src/config/routes.config.ts` and enable entries in `src/config/navigation.config.ts`.
19. **Add automated tests**: Write backend unit/integration/e2e tests (`apps/api/test/`) and frontend Vitest component/hook tests (`apps/admin-web/tests/`).
20. **Verify end-to-end functionality**: Run `pnpm check` and `pnpm build` before opening a pull request.
