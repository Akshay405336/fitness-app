-- CreateEnum
CREATE TYPE "NutrientUnit" AS ENUM ('G', 'MG', 'MCG', 'KCAL');

-- CreateTable
CREATE TABLE "nutrients" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "unit" "NutrientUnit" NOT NULL,
    "description" TEXT,
    "created_by_admin_id" UUID,
    "updated_by_admin_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "nutrients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "foods" (
    "id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "base_quantity_grams" DECIMAL(10,2) NOT NULL,
    "description" TEXT,
    "created_by_admin_id" UUID,
    "updated_by_admin_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "foods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_nutrient_values" (
    "id" UUID NOT NULL,
    "food_id" UUID NOT NULL,
    "nutrient_id" UUID NOT NULL,
    "value" DECIMAL(12,4) NOT NULL,

    CONSTRAINT "food_nutrient_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nutrition_audit_logs" (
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

    CONSTRAINT "nutrition_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "nutrients_updated_at_idx" ON "nutrients"("updated_at");

-- CreateIndex
CREATE INDEX "foods_updated_at_idx" ON "foods"("updated_at");

-- CreateIndex
CREATE INDEX "food_nutrient_values_food_id_idx" ON "food_nutrient_values"("food_id");

-- CreateIndex
CREATE INDEX "food_nutrient_values_nutrient_id_idx" ON "food_nutrient_values"("nutrient_id");

-- CreateIndex
CREATE UNIQUE INDEX "food_nutrient_values_food_id_nutrient_id_key" ON "food_nutrient_values"("food_id", "nutrient_id");

-- CreateIndex
CREATE INDEX "nutrition_audit_logs_entity_type_entity_id_created_at_idx" ON "nutrition_audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "nutrition_audit_logs_admin_user_id_created_at_idx" ON "nutrition_audit_logs"("admin_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "food_nutrient_values" ADD CONSTRAINT "food_nutrient_values_food_id_fkey" FOREIGN KEY ("food_id") REFERENCES "foods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_nutrient_values" ADD CONSTRAINT "food_nutrient_values_nutrient_id_fkey" FOREIGN KEY ("nutrient_id") REFERENCES "nutrients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nutrition_audit_logs" ADD CONSTRAINT "nutrition_audit_logs_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
