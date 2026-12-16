-- CreateTable
CREATE TABLE "workout_weeks" (
    "id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "created_by_admin_id" UUID,
    "updated_by_admin_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "workout_weeks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_week_days" (
    "id" UUID NOT NULL,
    "workout_week_id" UUID NOT NULL,
    "day_position" INTEGER NOT NULL,
    "is_rest_day" BOOLEAN NOT NULL DEFAULT false,
    "workout_day_id" UUID,

    CONSTRAINT "workout_week_days_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "workout_weeks_updated_at_idx" ON "workout_weeks"("updated_at");

-- CreateIndex
CREATE INDEX "workout_week_days_workout_week_id_idx" ON "workout_week_days"("workout_week_id");

-- CreateIndex
CREATE INDEX "workout_week_days_workout_day_id_idx" ON "workout_week_days"("workout_day_id");

-- CreateIndex
CREATE UNIQUE INDEX "workout_week_days_workout_week_id_day_position_key" ON "workout_week_days"("workout_week_id", "day_position");

-- AddForeignKey
ALTER TABLE "workout_week_days" ADD CONSTRAINT "workout_week_days_workout_week_id_fkey" FOREIGN KEY ("workout_week_id") REFERENCES "workout_weeks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_week_days" ADD CONSTRAINT "workout_week_days_workout_day_id_fkey" FOREIGN KEY ("workout_day_id") REFERENCES "workout_days"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
