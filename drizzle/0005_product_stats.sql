CREATE TABLE "product_stats" (
	"product_id" bigint NOT NULL,
	"day" date NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"cart_adds" integer DEFAULT 0 NOT NULL,
	"whatsapp_taps" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "product_stats_product_id_day_pk" PRIMARY KEY("product_id","day")
);
