# Frontend Architecture

The `apps/admin-web` application uses **Next.js 16 App Router**, **React 19**, **Tailwind CSS v4 (CSS-first)**, **shadcn/ui**, **TanStack Query v5**, **TanStack Table v8**, and **React Hook Form + Zod**.

## Architectural Diagram

```mermaid
flowchart TD
  AppRouter["src/app (Routes, Layouts, Boundaries)"] --> Features["src/features/* (API, Hooks, Components, Schemas)"]
  AppRouter --> SharedLayout["src/components/layout"]
  Features --> SharedUI["src/components/{common,forms,data-table,charts,feedback}"]
  SharedUI --> Primitives["src/components/ui (shadcn/ui)"]
  Features --> Lib["src/lib/{api,query,dates,formatting}"]
  Features --> Contracts["@fitness/contracts"]
```

## Directory Responsibilities

- `src/app/`: Thin route files, route groups (`(auth)`, `(dashboard)`), layouts, `loading.tsx`, `error.tsx`, `not-found.tsx`.
- `src/features/<feature>/`: Domain-scoped `api/`, `components/`, `hooks/`, `schemas/`, `types/`, `constants/`, `utils/`.
- `src/components/`: Reusable presentation and interaction primitives decoupled from business logic (`ui/`, `layout/`, `common/`, `forms/`, `data-table/`, `feedback/`, `charts/`).
- `src/lib/api/`: Centralized Fetch HTTP client (`client.ts` for browser, `server-client.ts` for RSC/server actions), error normalization (`ApiClientError`), and query-string serialization.
- `src/lib/query/`: Per-request `QueryClient` factory, standardized `queryKeys`, and retry policies (never retrying 4xx validation/auth errors or mutations).
- `src/stores/`: Zustand client-only UI state (never duplicate server state into Zustand).

## Theme System

Semantic CSS variables are defined in `src/app/globals.css` using Tailwind CSS v4 `@theme inline` and `.dark` class switching via `next-themes`:

- **Light**: Primary `#C2410C`, Hover `#9A3412`, Accent `#F97316` / `#FFF2E7`, Background `#F8F9FB`, Card `#FFFFFF`, Border `#E4E4E7`.
- **Dark**: Primary `#FF8A3D`, Background `#101012`, Card/Popover `#1C1C20`, Muted `#27272A`, Border `#303036`.
- Semantic status tokens (`--success`, `--warning`, `--destructive`, `--info`, and `*-surface` variants) ensure consistent contrast across badges, alerts, and charts.

## Production Safety

- The Phase 1 unauthenticated dashboard preview in `src/app/(dashboard)/layout.tsx` and `src/app/page.tsx` is strictly gated so `NODE_ENV === 'production'` never exposes an unprotected admin preview.
- Administrator authentication and route protection will be wired in Phase 2.
