# Workout Management API & Mobile Catalog Contract

## 1. Admin Endpoints (Authenticated `AdminAuthGuard`)

All admin endpoints are prefixed with `/api/v1/admin/workouts` and require a valid Administrator Bearer JWT (`SUPER_ADMIN`). In `apps/admin-web`, browser requests go through the Next.js Same-Origin BFF `/api/admin/workouts/[...path]` which enforces CSRF origin validation and injects `HttpOnly` JWT cookies.

### Master Data

- **Categories** (`/categories`): `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `PATCH /:id/status`, `POST /:id/archive`, `POST /:id/restore`, `DELETE /:id`
- **Muscle Groups** (`/muscle-groups`): `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `PATCH /:id/status`, `POST /:id/archive`, `POST /:id/restore`, `DELETE /:id`
- **Equipment** (`/equipment`): `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `PATCH /:id/status`, `POST /:id/archive`, `POST /:id/restore`, `DELETE /:id`
- **Integrity Guarantees**: Case-insensitive name uniqueness (`LOWER(name)`), unique slug, and reference protection blocking deletion (`CATEGORY_IN_USE`, `MUSCLE_GROUP_IN_USE`, `EQUIPMENT_IN_USE`).

### Media Assets (`/media`)

- `POST /upload` (`multipart/form-data` with `file`, `purpose`):
  - **Images** (`image/jpeg`, `image/png`, `image/webp`): Max **5 MB**
  - **Videos** (`video/mp4`, `video/webm`, `video/quicktime`): Max **100 MB**
  - Enforces server-side **magic-byte verification** matching declared MIME type.
- `GET /:id/content`: Supports HTTP `Range: bytes=...` (`206 Partial Content`, `Accept-Ranges: bytes`, `Content-Range`) for HTML5 `<video>` seeking.
- `DELETE /:id`: Blocked (`MEDIA_ASSET_IN_USE`) if referenced by any Exercise or Package Revision.

### Exercise Library (`/exercises`)

- `GET /`, `GET /:id`, `GET /:id/usage`, `POST /`, `PATCH /:id`, `PUT /:id/alternatives`
- Lifecycle: `POST /:id/publish`, `POST /:id/unpublish`, `POST /:id/archive`, `POST /:id/restore`, `POST /:id/duplicate`, `DELETE /:id`
- **Tracking Modes**: `REPS`, `WEIGHT_AND_REPS`, `DURATION`, `DISTANCE`, `DISTANCE_AND_DURATION`.
- **Rules**: At least 1 category, 1 location, and 1 primary muscle group; no primary/secondary muscle overlap; empty equipment array represents Bodyweight / No Equipment; alternatives prevent self-reference and duplicates.

### Workout Packages & Builder (`/packages`)

- Metadata & Discovery: `GET /`, `GET /:packageId`, `POST /`, `PATCH /:packageId`, `PATCH /:packageId/duration`
- Schedule Builder:
  - `PATCH /:packageId/weeks/:weekNumber`
  - `PATCH /:packageId/days/:dayId` (`confirmClearExercises` required when converting populated workout day to `REST`)
  - `POST /:packageId/days/:dayId/exercises`
  - `PATCH /:packageId/days/:dayId/exercises/:assignmentId`
  - `DELETE /:packageId/days/:dayId/exercises/:assignmentId`
  - `PUT /:packageId/days/:dayId/exercises/reorder`
- Productivity & Cloning:
  - `POST /:packageId/days/:dayId/copy` (`overwriteExisting` confirmation when targets contain configured data)
  - `POST /:packageId/weeks/:weekNumber/copy` (`confirmPartialWeek` confirmation when copying full week onto a partial week such as Week 5 of a 30-day program)
  - `POST /:packageId/duplicate`
- Validation & Lifecycle:
  - `GET /:packageId/validation`
  - `POST /:packageId/publish`, `POST /:packageId/unpublish`, `POST /:packageId/archive`, `POST /:packageId/restore`

## 2. Mobile Catalog Read API (`/api/v1/workouts`)

Designed for Phase 4 Mobile App consumption:

- `GET /api/v1/workouts/packages`: Lists **only** `PUBLISHED` packages serving their immutable `currentPublishedRevision`. Never leaks `DRAFT`, `ARCHIVED`, or in-progress draft revisions of already-published packages.
- `GET /api/v1/workouts/packages/:idOrSlug`:
  - `FREE` packages return full weeks, days, phases, exercises, prescriptions, instructions, and public media URLs.
  - `PREMIUM` packages return metadata, week/day outline, `accessType: "PREMIUM"`, `isLocked: true`, and redact `exercises: []` without verified subscription entitlement.
- `GET /api/v1/workouts/media/:id/content`: Serves cover/banner images and free exercise media with HTTP `Range` support; rejects strictly `PREMIUM`-locked exercise video streams with `403 Forbidden` and draft/unpublished media with `404 Not Found`.
