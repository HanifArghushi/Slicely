import "dotenv/config"
import { Pool } from "pg"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "@prisma/client"
import { resetDemoData } from "../src/lib/demo/resetDemoData"
import { getAccountConfig } from "../src/lib/demo/accounts"

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

// The seed and the daily /api/cron/reset-demo route share resetDemoData(),
// so a fresh database and a reset database always contain the same demo data.
async function main() {
  const accounts = getAccountConfig()
  if (!accounts) {
    throw new Error("KITCHEN_EMAIL, KITCHEN_PASSWORD, ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env before seeding!")
  }

  console.log("Seeding demo data...")
  const summary = await resetDemoData(prisma, accounts)

  console.log("")
  console.log("Database seeded successfully!")
  console.log("")
  console.log("Summary:")
  console.log(`- ${summary.sharedData} shared data entries`)
  console.log(`- ${summary.categories} categories`)
  console.log(`- ${summary.menuItems} menu items`)
  console.log(`- ${summary.settings} settings entries (restaurant info, opening hours 24/7)`)
  console.log(`- ${summary.users} users (kitchen + admin)`)
  console.log(`- ${summary.orders} sample orders`)
  console.log("")
  console.log("Accounts (passwords from .env):")
  console.log(`Kitchen: ${accounts.kitchenEmail}`)
  console.log(`Admin: ${accounts.adminEmail}`)
}

main()
  .catch((e) => {
    console.error("Seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    await pool.end()
  })
