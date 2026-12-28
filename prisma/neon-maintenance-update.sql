-- Maintenance mode. Run in the Neon SQL Editor (project rapid-credit-68805864, branch production,
-- database neondb) BEFORE merging the maintenance mode pull request.
-- Safe to run more than once. It only ADDS two columns; no existing data changes. The shop stays open.
BEGIN;
ALTER TABLE "AppSettings" ADD COLUMN IF NOT EXISTS "maintenanceMode" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "AppSettings" ADD COLUMN IF NOT EXISTS "maintenanceMessage" TEXT NOT NULL DEFAULT '';
COMMIT;

-- Check afterwards (expect 2 rows):
-- SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'AppSettings' AND column_name LIKE 'maintenance%';
