-- CreateEnum
CREATE TYPE "MasterDataStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "BodyRegion" AS ENUM ('UPPER_BODY', 'LOWER_BODY', 'CORE', 'FULL_BODY');

-- CreateEnum
CREATE TYPE "MuscleGroupRole" AS ENUM ('PRIMARY', 'SECONDARY');

-- CreateEnum
CREATE TYPE "WorkoutDifficulty" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "WorkoutLocation" AS ENUM ('HOME', 'GYM', 'OUTDOOR');

-- CreateEnum
CREATE TYPE "ExerciseTrackingMode" AS ENUM ('REPS', 'WEIGHT_AND_REPS', 'DURATION', 'DISTANCE', 'DISTANCE_AND_DURATION');

-- CreateEnum
CREATE TYPE "ContentPublishStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "MediaAssetKind" AS ENUM ('IMAGE', 'VIDEO');

-- CreateEnum
CREATE TYPE "MediaAssetPurpose" AS ENUM ('EXERCISE_THUMBNAIL', 'EXERCISE_VIDEO', 'PACKAGE_COVER', 'PACKAGE_BANNER', 'GENERAL');

-- CreateEnum
CREATE TYPE "WorkoutGoal" AS ENUM ('STRENGTH', 'HYPERTROPHY', 'FAT_LOSS', 'ENDURANCE', 'MOBILITY', 'GENERAL_FITNESS', 'ATHLETIC_PERFORMANCE');

-- CreateEnum
CREATE TYPE "PackageAccessType" AS ENUM ('FREE', 'PREMIUM');

-- CreateEnum
CREATE TYPE "PackageRevisionStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "WorkoutDayType" AS ENUM ('UNCONFIGURED', 'WORKOUT', 'REST', 'ACTIVE_RECOVERY', 'ASSESSMENT');

-- CreateEnum
CREATE TYPE "WorkoutPhase" AS ENUM ('WARM_UP', 'MAIN_WORKOUT', 'COOL_DOWN');

-- CreateTable
CREATE TABLE "workout_categories" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "status" "MasterDataStatus" NOT NULL DEFAULT 'ACTIVE',
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "workout_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "muscle_groups" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "body_region" "BodyRegion" NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "status" "MasterDataStatus" NOT NULL DEFAULT 'ACTIVE',
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "muscle_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipment" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "status" "MasterDataStatus" NOT NULL DEFAULT 'ACTIVE',
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "equipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "provider" VARCHAR(32) NOT NULL,
    "media_kind" "MediaAssetKind" NOT NULL,
    "purpose" "MediaAssetPurpose" NOT NULL,
    "original_file_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(120) NOT NULL,
    "file_size_bytes" INTEGER NOT NULL,
    "checksum_sha256" VARCHAR(64),
    "width" INTEGER,
    "height" INTEGER,
    "duration_seconds" INTEGER,
    "uploaded_by_admin_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exercises" (
    "id" UUID NOT NULL,
    "exercise_code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "short_description" VARCHAR(500),
    "description" TEXT,
    "difficulty" "WorkoutDifficulty" NOT NULL,
    "locations" "WorkoutLocation"[],
    "tracking_mode" "ExerciseTrackingMode" NOT NULL,
    "instructions" JSONB NOT NULL DEFAULT '[]',
    "safety_notes" TEXT,
    "thumbnail_media_id" UUID,
    "video_media_id" UUID,
    "default_sets" INTEGER,
    "default_reps_min" INTEGER,
    "default_reps_max" INTEGER,
    "default_weight_kg" DECIMAL(8,2),
    "default_duration_seconds" INTEGER,
    "default_distance_meters" DECIMAL(10,2),
    "default_rest_seconds" INTEGER,
    "default_tempo" VARCHAR(40),
    "status" "ContentPublishStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "published_version" INTEGER,
    "published_snapshot" JSONB,
    "published_at" TIMESTAMPTZ(6),
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exercise_categories" (
    "exercise_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,

    CONSTRAINT "exercise_categories_pkey" PRIMARY KEY ("exercise_id","category_id")
);

-- CreateTable
CREATE TABLE "exercise_muscle_groups" (
    "exercise_id" UUID NOT NULL,
    "muscle_group_id" UUID NOT NULL,
    "role" "MuscleGroupRole" NOT NULL,

    CONSTRAINT "exercise_muscle_groups_pkey" PRIMARY KEY ("exercise_id","muscle_group_id")
);

-- CreateTable
CREATE TABLE "exercise_equipment" (
    "exercise_id" UUID NOT NULL,
    "equipment_id" UUID NOT NULL,

    CONSTRAINT "exercise_equipment_pkey" PRIMARY KEY ("exercise_id","equipment_id")
);

-- CreateTable
CREATE TABLE "exercise_alternatives" (
    "exercise_id" UUID NOT NULL,
    "alternative_exercise_id" UUID NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "note" VARCHAR(255),

    CONSTRAINT "exercise_alternatives_pkey" PRIMARY KEY ("exercise_id","alternative_exercise_id")
);

-- CreateTable
CREATE TABLE "workout_packages" (
    "id" UUID NOT NULL,
    "package_code" VARCHAR(64) NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "status" "ContentPublishStatus" NOT NULL DEFAULT 'DRAFT',
    "current_draft_revision_id" UUID,
    "current_published_revision_id" UUID,
    "published_at" TIMESTAMPTZ(6),
    "archived_at" TIMESTAMPTZ(6),
    "created_by_admin_id" UUID,
    "updated_by_admin_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "workout_packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_package_revisions" (
    "id" UUID NOT NULL,
    "package_id" UUID NOT NULL,
    "revision_number" INTEGER NOT NULL,
    "revision_status" "PackageRevisionStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "title" VARCHAR(180) NOT NULL,
    "short_description" VARCHAR(500),
    "description" TEXT,
    "goal" "WorkoutGoal" NOT NULL,
    "difficulty" "WorkoutDifficulty" NOT NULL,
    "access_type" "PackageAccessType" NOT NULL DEFAULT 'FREE',
    "locations" "WorkoutLocation"[],
    "duration_days" INTEGER NOT NULL,
    "total_weeks" INTEGER NOT NULL,
    "estimated_minutes_per_day" INTEGER,
    "cover_media_id" UUID,
    "banner_media_id" UUID,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMPTZ(6),
    "created_by_admin_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "workout_package_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_package_revision_categories" (
    "revision_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,

    CONSTRAINT "workout_package_revision_categories_pkey" PRIMARY KEY ("revision_id","category_id")
);

-- CreateTable
CREATE TABLE "workout_package_revision_muscle_groups" (
    "revision_id" UUID NOT NULL,
    "muscle_group_id" UUID NOT NULL,

    CONSTRAINT "workout_package_revision_muscle_groups_pkey" PRIMARY KEY ("revision_id","muscle_group_id")
);

-- CreateTable
CREATE TABLE "workout_package_weeks" (
    "id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "week_number" INTEGER NOT NULL,
    "title" VARCHAR(180),
    "description" TEXT,

    CONSTRAINT "workout_package_weeks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_package_days" (
    "id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "week_id" UUID NOT NULL,
    "week_number" INTEGER NOT NULL,
    "day_of_week" INTEGER NOT NULL,
    "overall_day_number" INTEGER NOT NULL,
    "day_type" "WorkoutDayType" NOT NULL DEFAULT 'UNCONFIGURED',
    "title" VARCHAR(180),
    "description" TEXT,
    "focus_summary" VARCHAR(300),
    "estimated_duration_minutes" INTEGER,
    "notes" TEXT,

    CONSTRAINT "workout_package_days_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_package_day_exercises" (
    "id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "day_id" UUID NOT NULL,
    "exercise_id" UUID NOT NULL,
    "phase" "WorkoutPhase" NOT NULL DEFAULT 'MAIN_WORKOUT',
    "sort_order" INTEGER NOT NULL,
    "tracking_mode_override" "ExerciseTrackingMode",
    "sets" INTEGER,
    "reps_min" INTEGER,
    "reps_max" INTEGER,
    "target_weight_kg" DECIMAL(8,2),
    "duration_seconds" INTEGER,
    "distance_meters" DECIMAL(10,2),
    "rest_seconds" INTEGER,
    "tempo" VARCHAR(40),
    "notes" TEXT,
    "is_optional" BOOLEAN NOT NULL DEFAULT false,
    "exercise_snapshot" JSONB,

    CONSTRAINT "workout_package_day_exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_audit_logs" (
    "id" UUID NOT NULL,
    "admin_user_id" UUID,
    "entity_type" VARCHAR(64) NOT NULL,
    "entity_id" UUID NOT NULL,
    "action" VARCHAR(64) NOT NULL,
    "request_id" VARCHAR(100),
    "ip_address" VARCHAR(64),
    "user_agent" VARCHAR(512),
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workout_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "workout_categories_slug_key" ON "workout_categories"("slug");

-- CreateIndex
CREATE INDEX "workout_categories_status_display_order_idx" ON "workout_categories"("status", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "muscle_groups_slug_key" ON "muscle_groups"("slug");

-- CreateIndex
CREATE INDEX "muscle_groups_body_region_status_idx" ON "muscle_groups"("body_region", "status");

-- CreateIndex
CREATE INDEX "muscle_groups_status_display_order_idx" ON "muscle_groups"("status", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "equipment_slug_key" ON "equipment"("slug");

-- CreateIndex
CREATE INDEX "equipment_status_display_order_idx" ON "equipment"("status", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_storage_key_key" ON "media_assets"("storage_key");

-- CreateIndex
CREATE INDEX "media_assets_media_kind_purpose_idx" ON "media_assets"("media_kind", "purpose");

-- CreateIndex
CREATE INDEX "media_assets_uploaded_by_admin_id_idx" ON "media_assets"("uploaded_by_admin_id");

-- CreateIndex
CREATE UNIQUE INDEX "exercises_exercise_code_key" ON "exercises"("exercise_code");

-- CreateIndex
CREATE UNIQUE INDEX "exercises_slug_key" ON "exercises"("slug");

-- CreateIndex
CREATE INDEX "exercises_status_difficulty_idx" ON "exercises"("status", "difficulty");

-- CreateIndex
CREATE INDEX "exercises_tracking_mode_status_idx" ON "exercises"("tracking_mode", "status");

-- CreateIndex
CREATE INDEX "exercise_categories_category_id_idx" ON "exercise_categories"("category_id");

-- CreateIndex
CREATE INDEX "exercise_muscle_groups_muscle_group_id_role_idx" ON "exercise_muscle_groups"("muscle_group_id", "role");

-- CreateIndex
CREATE INDEX "exercise_equipment_equipment_id_idx" ON "exercise_equipment"("equipment_id");

-- CreateIndex
CREATE INDEX "exercise_alternatives_alternative_exercise_id_idx" ON "exercise_alternatives"("alternative_exercise_id");

-- CreateIndex
CREATE UNIQUE INDEX "workout_packages_package_code_key" ON "workout_packages"("package_code");

-- CreateIndex
CREATE UNIQUE INDEX "workout_packages_slug_key" ON "workout_packages"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "workout_packages_current_draft_revision_id_key" ON "workout_packages"("current_draft_revision_id");

-- CreateIndex
CREATE UNIQUE INDEX "workout_packages_current_published_revision_id_key" ON "workout_packages"("current_published_revision_id");

-- CreateIndex
CREATE INDEX "workout_packages_status_updated_at_idx" ON "workout_packages"("status", "updated_at");

-- CreateIndex
CREATE INDEX "workout_package_revisions_package_id_revision_status_idx" ON "workout_package_revisions"("package_id", "revision_status");

-- CreateIndex
CREATE INDEX "workout_package_revisions_access_type_difficulty_goal_idx" ON "workout_package_revisions"("access_type", "difficulty", "goal");

-- CreateIndex
CREATE UNIQUE INDEX "workout_package_revisions_package_id_revision_number_key" ON "workout_package_revisions"("package_id", "revision_number");

-- CreateIndex
CREATE INDEX "workout_package_revision_categories_category_id_idx" ON "workout_package_revision_categories"("category_id");

-- CreateIndex
CREATE INDEX "workout_package_revision_muscle_groups_muscle_group_id_idx" ON "workout_package_revision_muscle_groups"("muscle_group_id");

-- CreateIndex
CREATE UNIQUE INDEX "workout_package_weeks_revision_id_week_number_key" ON "workout_package_weeks"("revision_id", "week_number");

-- CreateIndex
CREATE INDEX "workout_package_days_revision_id_week_number_day_of_week_idx" ON "workout_package_days"("revision_id", "week_number", "day_of_week");

-- CreateIndex
CREATE UNIQUE INDEX "workout_package_days_revision_id_overall_day_number_key" ON "workout_package_days"("revision_id", "overall_day_number");

-- CreateIndex
CREATE UNIQUE INDEX "workout_package_days_week_id_day_of_week_key" ON "workout_package_days"("week_id", "day_of_week");

-- CreateIndex
CREATE INDEX "workout_package_day_exercises_revision_id_idx" ON "workout_package_day_exercises"("revision_id");

-- CreateIndex
CREATE INDEX "workout_package_day_exercises_exercise_id_idx" ON "workout_package_day_exercises"("exercise_id");

-- CreateIndex
CREATE UNIQUE INDEX "workout_package_day_exercises_day_id_phase_sort_order_key" ON "workout_package_day_exercises"("day_id", "phase", "sort_order");

-- CreateIndex
CREATE INDEX "workout_audit_logs_entity_type_entity_id_created_at_idx" ON "workout_audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "workout_audit_logs_admin_user_id_created_at_idx" ON "workout_audit_logs"("admin_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploaded_by_admin_id_fkey" FOREIGN KEY ("uploaded_by_admin_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_thumbnail_media_id_fkey" FOREIGN KEY ("thumbnail_media_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_video_media_id_fkey" FOREIGN KEY ("video_media_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercise_categories" ADD CONSTRAINT "exercise_categories_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercise_categories" ADD CONSTRAINT "exercise_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "workout_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercise_muscle_groups" ADD CONSTRAINT "exercise_muscle_groups_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercise_muscle_groups" ADD CONSTRAINT "exercise_muscle_groups_muscle_group_id_fkey" FOREIGN KEY ("muscle_group_id") REFERENCES "muscle_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercise_equipment" ADD CONSTRAINT "exercise_equipment_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercise_equipment" ADD CONSTRAINT "exercise_equipment_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercise_alternatives" ADD CONSTRAINT "exercise_alternatives_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercise_alternatives" ADD CONSTRAINT "exercise_alternatives_alternative_exercise_id_fkey" FOREIGN KEY ("alternative_exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_packages" ADD CONSTRAINT "workout_packages_current_draft_revision_id_fkey" FOREIGN KEY ("current_draft_revision_id") REFERENCES "workout_package_revisions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_packages" ADD CONSTRAINT "workout_packages_current_published_revision_id_fkey" FOREIGN KEY ("current_published_revision_id") REFERENCES "workout_package_revisions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_revisions" ADD CONSTRAINT "workout_package_revisions_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "workout_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_revisions" ADD CONSTRAINT "workout_package_revisions_cover_media_id_fkey" FOREIGN KEY ("cover_media_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_revisions" ADD CONSTRAINT "workout_package_revisions_banner_media_id_fkey" FOREIGN KEY ("banner_media_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_revision_categories" ADD CONSTRAINT "workout_package_revision_categories_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "workout_package_revisions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_revision_categories" ADD CONSTRAINT "workout_package_revision_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "workout_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_revision_muscle_groups" ADD CONSTRAINT "workout_package_revision_muscle_groups_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "workout_package_revisions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_revision_muscle_groups" ADD CONSTRAINT "workout_package_revision_muscle_groups_muscle_group_id_fkey" FOREIGN KEY ("muscle_group_id") REFERENCES "muscle_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_weeks" ADD CONSTRAINT "workout_package_weeks_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "workout_package_revisions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_days" ADD CONSTRAINT "workout_package_days_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "workout_package_revisions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_days" ADD CONSTRAINT "workout_package_days_week_id_fkey" FOREIGN KEY ("week_id") REFERENCES "workout_package_weeks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_day_exercises" ADD CONSTRAINT "workout_package_day_exercises_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "workout_package_revisions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_day_exercises" ADD CONSTRAINT "workout_package_day_exercises_day_id_fkey" FOREIGN KEY ("day_id") REFERENCES "workout_package_days"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_day_exercises" ADD CONSTRAINT "workout_package_day_exercises_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_audit_logs" ADD CONSTRAINT "workout_audit_logs_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Custom PostgreSQL Constraints & Partial Unique Indexes for Workout Management
CREATE UNIQUE INDEX "uq_workout_categories_name_ci" ON "workout_categories" (LOWER("name"));
CREATE UNIQUE INDEX "uq_muscle_groups_name_ci" ON "muscle_groups" (LOWER("name"));
CREATE UNIQUE INDEX "uq_equipment_name_ci" ON "equipment" (LOWER("name"));
CREATE UNIQUE INDEX "uq_exercises_name_ci" ON "exercises" (LOWER("name"));
CREATE UNIQUE INDEX "uq_exercises_code_ci" ON "exercises" (LOWER("exercise_code"));
CREATE UNIQUE INDEX "uq_workout_packages_code_ci" ON "workout_packages" (LOWER("package_code"));

CREATE UNIQUE INDEX "uq_workout_package_single_draft_revision"
  ON "workout_package_revisions" ("package_id")
  WHERE "revision_status" = 'DRAFT';

CREATE UNIQUE INDEX "uq_workout_package_single_published_revision"
  ON "workout_package_revisions" ("package_id")
  WHERE "revision_status" = 'PUBLISHED';

ALTER TABLE "exercise_alternatives"
  ADD CONSTRAINT "chk_exercise_alternatives_no_self"
  CHECK ("exercise_id" <> "alternative_exercise_id");

ALTER TABLE "workout_package_revisions"
  ADD CONSTRAINT "chk_workout_package_revisions_duration_days"
  CHECK ("duration_days" >= 1 AND "duration_days" <= 365);

ALTER TABLE "workout_package_revisions"
  ADD CONSTRAINT "chk_workout_package_revisions_total_weeks"
  CHECK ("total_weeks" >= 1);

ALTER TABLE "workout_package_weeks"
  ADD CONSTRAINT "chk_workout_package_weeks_number"
  CHECK ("week_number" >= 1);

ALTER TABLE "workout_package_days"
  ADD CONSTRAINT "chk_workout_package_days_of_week"
  CHECK ("day_of_week" >= 1 AND "day_of_week" <= 7);

ALTER TABLE "workout_package_days"
  ADD CONSTRAINT "chk_workout_package_days_overall_number"
  CHECK ("overall_day_number" >= 1);
