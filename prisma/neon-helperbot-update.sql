-- Telegram helper bot answers. Run in the Neon SQL Editor (project rapid-credit-68805864, branch production,
-- database neondb) BEFORE merging the helper bot pull request.
-- Safe to run more than once. It only ADDS a table; no existing data changes.
BEGIN;
CREATE TABLE IF NOT EXISTS "BotAnswer" (
  "id" SERIAL NOT NULL,
  "keywords" TEXT NOT NULL,
  "answer" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "alertOwner" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BotAnswer_pkey" PRIMARY KEY ("id")
);
COMMIT;

-- Check afterwards (expect 7 rows):
-- SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'BotAnswer';
