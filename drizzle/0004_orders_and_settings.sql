CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"store_name" text NOT NULL,
	"tagline" text DEFAULT '' NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"logo_url" text DEFAULT '' NOT NULL,
	"favicon_url" text DEFAULT '' NOT NULL,
	"slides" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"whatsapp_number" text DEFAULT '' NOT NULL,
	"socials" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"hours" text DEFAULT '' NOT NULL,
	"delivery_info" text DEFAULT '' NOT NULL,
	"website_url" text DEFAULT '' NOT NULL,
	"contact_url" text DEFAULT '' NOT NULL,
	"hero_link_label" text DEFAULT '' NOT NULL,
	"hero_link_url" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_single_row" CHECK ("settings"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "customer_name" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'pending';--> statement-breakpoint
UPDATE "orders" SET "status" = 'pending' WHERE "status" = 'pending_handoff';
--> statement-breakpoint
-- Carries over the details that used to be hardcoded. Only runs for the store
-- that already has listings, so a new copy of this repo starts blank.
INSERT INTO "settings" ("store_name", "tagline", "bio", "website_url", "contact_url", "hero_link_label", "hero_link_url", "slides")
SELECT
	'CoffeeMug',
	'by Coffeex86',
	'CoffeeMug is a store page for coffee (go figure). Services I offer and stuff I wanna sell are available for your perusal below.',
	'https://coffeex86.netlify.app',
	'https://coffeex86.netlify.app/pages/contact',
	'Learn how this was made',
	'https://coffeex86.netlify.app',
	'[
		{"url": "/slides/slide-1.svg", "alt": "CoffeeMug studio emblem with warm peach steam accents", "label": "CoffeeMug Studio", "caption": "Objects, creative services, and small-batch drops."},
		{"url": "/slides/slide-2.svg", "alt": "Curated pin layout preview in offwhite, black, and peach", "label": "Curated Pins", "caption": "Browse physical goods and freelance services side by side."},
		{"url": "/slides/slide-3.svg", "alt": "Direct WhatsApp handoff illustration", "label": "Direct Handoff", "caption": "Save items on your device and order straight via WhatsApp."}
	]'::jsonb
WHERE EXISTS (SELECT 1 FROM "products");
