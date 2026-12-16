-- AlterTable
ALTER TABLE "exercises" ADD COLUMN     "category_label" VARCHAR(160),
ADD COLUMN     "equipment_label" VARCHAR(255),
ADD COLUMN     "how_to_perform" TEXT,
ADD COLUMN     "target_muscles_label" VARCHAR(255);

-- AlterTable
ALTER TABLE "workout_package_revisions" ADD COLUMN     "goal_label" VARCHAR(160),
ALTER COLUMN "goal" SET DEFAULT 'GENERAL_FITNESS';
