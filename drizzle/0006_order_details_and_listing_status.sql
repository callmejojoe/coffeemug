CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "slug_redirects" (
	"slug" text PRIMARY KEY NOT NULL,
	"product_id" bigint NOT NULL
);
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "admin_note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "fingerprint" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "status" text DEFAULT 'available' NOT NULL;--> statement-breakpoint
ALTER TABLE "slug_redirects" ADD CONSTRAINT "slug_redirects_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");--> statement-breakpoint
-- "Sold" and "hidden" used to be the same switch, so hidden listings become Sold.
UPDATE "products" SET "status" = 'sold' WHERE NOT "is_active";
--> statement-breakpoint
-- Ties past orders to their listings by ID, so renaming a URL can't lose them.
-- Items whose listing no longer exists are left as they are.
UPDATE "orders" SET "items_snapshot" = (
	SELECT jsonb_agg(
		CASE WHEN "products"."id" IS NULL THEN item
		ELSE item || jsonb_build_object('productId', "products"."id") END
		ORDER BY position
	)
	FROM jsonb_array_elements("orders"."items_snapshot") WITH ORDINALITY AS entries(item, position)
	LEFT JOIN "products" ON "products"."slug" = item->>'slug'
)
WHERE jsonb_typeof("items_snapshot") = 'array' AND jsonb_array_length("items_snapshot") > 0;
