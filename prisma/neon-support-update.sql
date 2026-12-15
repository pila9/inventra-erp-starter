-- Support messages without an email. Run in the Neon SQL Editor (project rapid-credit-68805864, branch production,
-- database neondb) BEFORE merging the support pull request.
-- Safe to run more than once. It only ADDS two columns and lets "email" be empty; no existing data changes.
BEGIN;
ALTER TABLE "SupportTicket" ADD COLUMN IF NOT EXISTS "phone" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SupportTicket" ADD COLUMN IF NOT EXISTS "telegram" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SupportTicket" ALTER COLUMN "email" SET DEFAULT '';
COMMIT;

-- Check afterwards (expect 3 rows: email, phone, telegram, each with default ''::text):
-- SELECT column_name, column_default FROM information_schema.columns
--   WHERE table_schema = 'public' AND table_name = 'SupportTicket' AND column_name IN ('email','phone','telegram');
