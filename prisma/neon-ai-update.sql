-- AI helper daily counter. Run in the Neon SQL Editor (project rapid-credit-68805864, branch production,
-- database neondb) BEFORE merging the AI helper pull request.
-- Safe to run more than once. It only ADDS a table; no existing data changes.
BEGIN;
CREATE TABLE IF NOT EXISTS "AiUsage" (
  "day" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "AiUsage_pkey" PRIMARY KEY ("day")
);
COMMIT;

-- Check afterwards (expect 2 rows: day, count):
-- SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'AiUsage' ORDER BY ordinal_position;
