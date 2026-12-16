-- DropIndex
DROP INDEX "workout_day_exercises_workout_day_id_exercise_id_key";

-- CreateIndex
CREATE INDEX "workout_day_exercises_workout_day_id_idx" ON "workout_day_exercises"("workout_day_id");
