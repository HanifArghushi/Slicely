-- Enable Row-Level Security (RLS) on every table. Added 9 Dec 2026.
--
-- WHY
-- Supabase publishes the "public" schema through its Data API (PostgREST). Anyone holding the
-- project URL and the public "anon" key could read, change and delete every table through it,
-- including password hashes ("User") and customer names and phone numbers ("Order").
-- Supabase's Security Advisor reported this as "rls_disabled_in_public".
--
-- WHAT IT DOES
-- RLS is switched on and NO policies (access rules) are added. With RLS on and no policies, the
-- anon and authenticated roles see no rows and cannot write anything, so the Data API is
-- effectively closed for these tables.
--
-- WHY THE APP STILL WORKS
-- The app does not use the Data API. It connects through Prisma as the "postgres" role, which owns
-- these tables and has BYPASSRLS, so RLS never applies to it. Checked before applying:
-- current_user = postgres, rolbypassrls = true, owner of all tables = postgres.
--
-- IF SOMETHING "DOESN'T WORK" LATER, CHECK HERE FIRST
-- - Code using the Supabase JS client (supabase-js) gets empty results or permission errors:
--   that is this migration. Add a policy for that one table and action only, for example:
--     CREATE POLICY "menu is public" ON "MenuItem" FOR SELECT TO anon USING (true);
--   Never add public policies to "User", "Order" or "Settings", and never write policies:
--   writes must go through the app's API (price checks, status rules, validation).
-- - Supabase Realtime "Postgres Changes" also follows RLS, so subscriptions from the browser
--   receive nothing. Prefer Realtime Broadcast sent by the server (no table access needed).
-- - The app's database user changed from "postgres" to a role without BYPASSRLS: the app would
--   then be blocked too. Keep the app on the owner role, or add policies for the new role.
--
-- NEW TABLES
-- Every migration that creates a table must also contain:
--   ALTER TABLE "<TableName>" ENABLE ROW LEVEL SECURITY;
-- Prisma does not do this automatically. Without it, Supabase reports the table again and it is
-- open through the Data API. (Reminder also at the top of prisma/schema.prisma.)

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Category" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MenuItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SharedData" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Discount" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
