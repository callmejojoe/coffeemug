ALTER TABLE "products" ADD COLUMN "images_tmp" text[] DEFAULT '{}' NOT NULL;
--> statement-breakpoint
UPDATE "products"
SET "images_tmp" = CASE
  WHEN "images" IS NULL OR jsonb_typeof("images") <> 'array' THEN '{}'::text[]
  ELSE COALESCE(
    (
      SELECT array_agg(
        CASE
          WHEN jsonb_typeof(elem) = 'string' THEN elem #>> '{}'
          WHEN jsonb_typeof(elem) = 'object' AND elem ? 'url' THEN elem ->> 'url'
          ELSE NULL
        END
        ORDER BY ord
      )
      FROM jsonb_array_elements("images") WITH ORDINALITY AS t(elem, ord)
      WHERE (
        (jsonb_typeof(elem) = 'string' AND length(trim(elem #>> '{}')) > 0)
        OR (jsonb_typeof(elem) = 'object' AND length(trim(COALESCE(elem ->> 'url', ''))) > 0)
      )
    ),
    '{}'::text[]
  )
END;
--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "images" DROP DEFAULT;
--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "images" SET DATA TYPE text[] USING "images_tmp";
--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "images" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "images_tmp";
