import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma CLI config (migrations and seed). The running app does not read this file:
// it connects with DATABASE_URL in src/lib/prisma.ts.
// - DATABASE_URL: Supabase "Transaction pooler" string (port 6543), for the app on Vercel
// - DIRECT_URL:   Supabase "Session pooler" or direct string (port 5432), for migrations,
//                 which need a normal session. Falls back to DATABASE_URL (e.g. local Postgres).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts",
  },
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
