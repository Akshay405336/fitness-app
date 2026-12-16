-- AlterTable
ALTER TABLE "workout_packages" ADD COLUMN     "cover_media_id" UUID,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "name" VARCHAR(180);

-- CreateTable
CREATE TABLE "workout_package_week_items" (
    "id" UUID NOT NULL,
    "workout_package_id" UUID NOT NULL,
    "workout_week_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "workout_package_week_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "workout_package_week_items_workout_package_id_idx" ON "workout_package_week_items"("workout_package_id");

-- CreateIndex
CREATE INDEX "workout_package_week_items_workout_week_id_idx" ON "workout_package_week_items"("workout_week_id");

-- CreateIndex
CREATE UNIQUE INDEX "workout_package_week_items_workout_package_id_sort_order_key" ON "workout_package_week_items"("workout_package_id", "sort_order");

-- CreateIndex
CREATE INDEX "workout_packages_cover_media_id_idx" ON "workout_packages"("cover_media_id");

-- AddForeignKey
ALTER TABLE "workout_packages" ADD CONSTRAINT "workout_packages_cover_media_id_fkey" FOREIGN KEY ("cover_media_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_week_items" ADD CONSTRAINT "workout_package_week_items_workout_package_id_fkey" FOREIGN KEY ("workout_package_id") REFERENCES "workout_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_package_week_items" ADD CONSTRAINT "workout_package_week_items_workout_week_id_fkey" FOREIGN KEY ("workout_week_id") REFERENCES "workout_weeks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Backfill name/description/cover_media_id on any existing workout_packages from active revision
UPDATE "workout_packages" wp
SET
    "name" = COALESCE(rev."title", wp."slug"),
    "description" = rev."description",
    "cover_media_id" = rev."cover_media_id"
FROM "workout_package_revisions" rev
WHERE wp."name" IS NULL
  AND rev."id" = COALESCE(wp."current_draft_revision_id", wp."current_published_revision_id");

UPDATE "workout_packages"
SET "name" = "slug"
WHERE "name" IS NULL;
