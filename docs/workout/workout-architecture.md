# Phase 3: Workout Management Architecture

This document describes the Domain-Driven Design (DDD), Clean Architecture, and database schema implemented for the Fitness Platform Workout Management module across `@fitness/contracts`, `apps/api`, and `apps/admin-web`.

## 1. Domain Hierarchy & Schedule Model

Workout programming follows a strict program-based hierarchy without a separate mandatory workout-template concept:

```mermaid
flowchart LR
    PKG["WorkoutPackage\n(packageCode, slug, status)"] --> REV["WorkoutPackageRevision\n(DRAFT | PUBLISHED | SUPERSEDED)"]
    REV --> WK["WorkoutPackageWeek\n(weekNumber 1..N)"]
    WK --> DAY["WorkoutPackageDay\n(dayOfWeek 1..7, overallDayNumber 1..D)"]
    DAY --> ASSIGN["WorkoutPackageDayExercise\n(WARM_UP | MAIN_WORKOUT | COOL_DOWN)"]
    ASSIGN --> EX["Exercise\n(trackingMode, media, instructions)"]
```

- **Configurable duration (`durationDays`)**: Every package supports any duration from `1` to `365` days.
- **Total weeks computation**: `totalWeeks = Math.ceil(durationDays / 7)`. For example, a 30-day program generates 5 weeks where Week 5 contains Days 29 and 30 (`dayOfWeek = 1, 2`).
- **Explicit day initialization**: All newly generated days start as `UNCONFIGURED`, never silently `REST`. Publishing is blocked until zero `UNCONFIGURED` days remain.

## 2. Database Entity-Relationship Diagram

```mermaid
erDiagram
    WORKOUT_CATEGORY ||--o{ EXERCISE_CATEGORY : categorizes
    EXERCISE ||--o{ EXERCISE_CATEGORY : has
    MUSCLE_GROUP ||--o{ EXERCISE_MUSCLE_GROUP : targets
    EXERCISE ||--o{ EXERCISE_MUSCLE_GROUP : "PRIMARY or SECONDARY"
    EQUIPMENT ||--o{ EXERCISE_EQUIPMENT : requires
    EXERCISE ||--o{ EXERCISE_EQUIPMENT : "empty = Bodyweight"
    EXERCISE ||--o{ EXERCISE_ALTERNATIVE : substitutes
    MEDIA_ASSET ||--o{ EXERCISE : "thumbnail / video"
    MEDIA_ASSET ||--o{ WORKOUT_PACKAGE_REVISION : "cover / banner"
    WORKOUT_PACKAGE ||--o{ WORKOUT_PACKAGE_REVISION : versions
    WORKOUT_PACKAGE_REVISION ||--o{ WORKOUT_PACKAGE_WEEK : contains
    WORKOUT_PACKAGE_WEEK ||--o{ WORKOUT_PACKAGE_DAY : spans
    WORKOUT_PACKAGE_DAY ||--o{ WORKOUT_PACKAGE_DAY_EXERCISE : schedules
    EXERCISE ||--o{ WORKOUT_PACKAGE_DAY_EXERCISE : "referenced in"
```

## 3. Immutable Revision & Safe Editing Workflow

Once a package is published (`revisionStatus = PUBLISHED`), its published revision and exercise snapshots become immutable to guarantee mobile clients never observe partial mid-edit program changes.

```mermaid
sequenceDiagram
    actor Admin
    participant Builder as Admin Builder API
    participant Repo as WorkoutPackageRepository
    participant Mobile as Mobile Catalog API (/api/v1/workouts)

    Admin->>Builder: Publish Package (v1)
    Builder->>Repo: Validate + Freeze exerciseSnapshot + Mark v1 PUBLISHED
    Mobile->>Repo: GET /api/v1/workouts/packages/:id
    Repo-->>Mobile: Serves immutable Published v1

    Admin->>Builder: Edit Published Package
    Builder->>Repo: ensureEditableDraftRevision() clones v1 -> Draft v2
    Repo-->>Builder: Updates Draft v2 (v1 untouched)
    Mobile->>Repo: GET /api/v1/workouts/packages/:id
    Repo-->>Mobile: Still serves unchanged Published v1

    Admin->>Builder: Publish Package (v2)
    Builder->>Repo: Atomically mark v1 SUPERSEDED and v2 PUBLISHED
    Mobile->>Repo: GET /api/v1/workouts/packages/:id
    Repo-->>Mobile: Serves Published v2
```

## 4. Clean Architecture & CQRS Boundaries

Inside `apps/api/src/modules/workout/`:

- **`domain/`**: Entities (`WorkoutCategoryEntity`, `MuscleGroupEntity`, `EquipmentEntity`, `MediaAssetEntity`, `ExerciseEntity`, `WorkoutPackageEntity`), Value Objects (`SlugVo`, `CodeVo`, prescription validator), Domain Services (`media-validation.domain-service.ts`, `package-validation.domain-service.ts`), Repository Interfaces & Injection Symbols. Strictly zero NestJS or Prisma imports.
- **`application/`**: Dedicated Command and Query classes, Handlers, Results (`create-category`, `upload-media`, `create-exercise`, `assign-day-exercises`, `copy-package-week`, `publish-package`, etc.), Application Ports (`MEDIA_CONTENT_PORT`, `WORKOUT_AUDIT_LOG_PORT`), and DTO mappers.
- **`infrastructure/`**: Prisma repositories & mappers using `TransactionPort` (`unwrapPrismaTransaction`), `PrismaWorkoutAuditLogAdapter`, and `LocalOrS3MediaContentAdapter` supporting S3 (`STORAGE_ENABLED=true && STORAGE_PROVIDER=s3`) and durable local dev storage with HTTP byte-range streaming.
- **`presentation/`**: Zod DTOs via `createZodDto`, controllers under `/api/v1/admin/workouts/*` protected by `AdminAuthGuard` + `@RequireAdminRoles(AdminRole.SUPER_ADMIN)`, and public mobile catalog read controller under `/api/v1/workouts/*`.
