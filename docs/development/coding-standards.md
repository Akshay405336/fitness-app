# Coding Standards

- **Strict TypeScript**: `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`. No `any`, no `@ts-ignore`, and no unnecessary type assertions.
- **Naming Conventions**:
  - Files: `kebab-case` (e.g., `jwt-token.service.ts`, `data-table.tsx`).
  - Classes and React components: `PascalCase`.
  - Variables, functions, and hooks: `camelCase`.
  - Constants and DI tokens: `UPPER_SNAKE_CASE`.
- **Logging**: Use NestJS `Logger` / Pino in `apps/api`. `console.log` is disallowed by ESLint. Never log secrets, tokens, TOTP URIs, passwords, or private user health records.
- **Formatting & Imports**: Enforced automatically via Prettier and `eslint-plugin-simple-import-sort`.
- **Package Management**: Use `pnpm` exclusively with `workspace:*` for internal packages.
