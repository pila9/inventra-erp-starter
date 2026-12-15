-- Promo codes for the shop. Run in the Neon SQL Editor (project rapid-credit-68805864, branch production,
-- database neondb) BEFORE merging the promo codes pull request.
-- Safe to run more than once. It only ADDS a table and two columns with defaults; no existing data changes.

BEGIN;

ALTER TABLE "SalesOrder" ADD COLUMN IF NOT EXISTS "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "SalesOrder" ADD COLUMN IF NOT EXISTS "discountCode" TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS "PromoCode" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "type" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "minOrderAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "maxUses" INTEGER,
    "oncePerCustomer" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromoCode_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PromoCode_code_key" ON "PromoCode"("code");

COMMIT;

-- Check afterwards (should list 2 columns, then 1 table):
-- SELECT column_name FROM information_schema.columns
--   WHERE table_name = 'SalesOrder' AND column_name IN ('discountCode', 'discountAmount');
-- SELECT table_name FROM information_schema.tables WHERE table_name = 'PromoCode';
