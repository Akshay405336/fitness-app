-- 1. Correct existing typo 'Protien' -> 'Protein' while preserving its UUID and food_nutrient_values
UPDATE "nutrients"
SET "name" = 'Protein'
WHERE LOWER(BTRIM("name")) = 'protien'
  AND NOT EXISTS (
    SELECT 1 FROM "nutrients" n2 WHERE LOWER(BTRIM(n2."name")) = 'protein'
  );

-- 2. Add internal stable identifier column as nullable first for non-destructive backfill
ALTER TABLE "nutrients" ADD COLUMN "code" VARCHAR(80);

-- 3. Populate canonical stable codes for core nutrients and derived uppercase codes for others
WITH computed AS (
  SELECT
    "id",
    CASE
      WHEN LOWER(BTRIM("name")) IN ('calories', 'calorie', 'energy') THEN 'CALORIES'
      WHEN LOWER(BTRIM("name")) IN ('protein', 'proteins', 'protien') THEN 'PROTEIN'
      WHEN LOWER(BTRIM("name")) IN ('carbohydrates', 'carbohydrate', 'carbs', 'carb') THEN 'CARBOHYDRATES'
      WHEN LOWER(BTRIM("name")) IN ('fat', 'fats', 'total fat') THEN 'FAT'
      WHEN LOWER(BTRIM("name")) IN ('fiber', 'fibre', 'dietary fiber', 'dietary fibre') THEN 'FIBER'
      ELSE COALESCE(
        NULLIF(REGEXP_REPLACE(UPPER(BTRIM("name")), '[^A-Z0-9]+', '_', 'g'), ''),
        'NUTRIENT'
      )
    END AS base_code,
    ROW_NUMBER() OVER (
      PARTITION BY
        CASE
          WHEN LOWER(BTRIM("name")) IN ('calories', 'calorie', 'energy') THEN 'CALORIES'
          WHEN LOWER(BTRIM("name")) IN ('protein', 'proteins', 'protien') THEN 'PROTEIN'
          WHEN LOWER(BTRIM("name")) IN ('carbohydrates', 'carbohydrate', 'carbs', 'carb') THEN 'CARBOHYDRATES'
          WHEN LOWER(BTRIM("name")) IN ('fat', 'fats', 'total fat') THEN 'FAT'
          WHEN LOWER(BTRIM("name")) IN ('fiber', 'fibre', 'dietary fiber', 'dietary fibre') THEN 'FIBER'
          ELSE COALESCE(
            NULLIF(REGEXP_REPLACE(UPPER(BTRIM("name")), '[^A-Z0-9]+', '_', 'g'), ''),
            'NUTRIENT'
          )
        END
      ORDER BY "created_at" ASC, "id" ASC
    ) AS rn
  FROM "nutrients"
)
UPDATE "nutrients" n
SET "code" = CASE
  WHEN computed.rn = 1 THEN LEFT(computed.base_code, 80)
  ELSE LEFT(computed.base_code, 68) || '_' || computed.rn::text
END
FROM computed
WHERE n."id" = computed."id";

-- 4. Enforce NOT NULL and uniqueness once backfilled
ALTER TABLE "nutrients" ALTER COLUMN "code" SET NOT NULL;
CREATE UNIQUE INDEX "nutrients_code_key" ON "nutrients"("code");
