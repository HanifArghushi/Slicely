// Restores the whole demo database to its seeded state:
// menu, categories, shared data (incl. any menu backups), settings, discounts,
// demo accounts and sample orders. Used by prisma/seed.ts and the daily
// /api/cron/reset-demo route, so both always produce exactly the same data.
// Uses relative imports only, because prisma/seed.ts runs outside Next.js (no "@/" alias).

import { Prisma, PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"
import menuData from "../../data/menu.json"
import { buildSampleOrders } from "./sampleOrders"
import type { AccountConfig } from "./accounts"

// the demo restaurant is open around the clock so reviewers can order at any time
// (same shape as settingsSchema in src/lib/validations.ts, read by /api/settings)
const ALL_DAY = { open: "00:00", close: "23:59", closed: false }
const OPEN_24_7 = {
  monday: ALL_DAY,
  tuesday: ALL_DAY,
  wednesday: ALL_DAY,
  thursday: ALL_DAY,
  friday: ALL_DAY,
  saturday: ALL_DAY,
  sunday: ALL_DAY,
}

const SHARED_DATA_KEYS = [
  "pizza_sizes",
  "signature_pizza_sizes",
  "drink_sizes",
  "meal_templates",
  "spices",
  "modifier_definitions",
  "standard_drinks_list",
  "pizza_toppings_list",
] as const

export interface ResetSummary {
  sharedData: number
  categories: number
  menuItems: number
  settings: number
  users: number
  orders: number
}

export async function resetDemoData(
  prisma: PrismaClient,
  accounts: AccountConfig,
  now: Date = new Date()
): Promise<ResetSummary> {
  // hash before opening the transaction so it stays short
  const [kitchenHash, adminHash] = await Promise.all([
    bcrypt.hash(accounts.kitchenPassword, 10),
    bcrypt.hash(accounts.adminPassword, 10),
  ])
  const sampleOrders = buildSampleOrders(now)

  return prisma.$transaction(
    async (tx) => {
      // clear everything (menu items go with their categories via onDelete: Cascade,
      // but delete them explicitly so the order doesn't depend on that)
      await tx.menuItem.deleteMany()
      await tx.category.deleteMany()
      await tx.sharedData.deleteMany()
      await tx.settings.deleteMany()
      await tx.order.deleteMany()
      await tx.discount.deleteMany()
      await tx.user.deleteMany()

      // shared data
      await tx.sharedData.createMany({
        data: SHARED_DATA_KEYS.map((key) => ({
          key,
          data: menuData.shared_data[key] as Prisma.InputJsonValue,
        })),
      })

      // categories and menu items
      let menuItems = 0
      for (let i = 0; i < menuData.categories.length; i++) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Menu JSON has dynamic structure
        const category = menuData.categories[i] as any

        const created = await tx.category.create({
          data: {
            categoryId: category.category_id,
            nameFi: category.name.fi,
            nameEn: category.name.en,
            type: category.type,
            sortOrder: i,
            sizeOptions: category.size_options || null,
            modifierRefs: category.modifier_refs || [],
            mealOption: category.meal_option || Prisma.DbNull,
            baseContents: category.base_contents || Prisma.DbNull,
          },
        })

        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Menu JSON has dynamic structure
        const items = category.items.map((item: any, j: number) => {
          // price structure depends on the category type
          let prices: Record<string, number> = {}
          if (item.base_prices) {
            prices = item.base_prices
          } else if (item.prices) {
            prices = item.prices
          } else if (item.price !== undefined) {
            prices = { default: item.price }
            if (item.meal_price !== undefined) {
              prices.meal = item.meal_price
            }
          }

          return {
            itemId: item.id,
            nameFi: item.name.fi,
            nameEn: item.name.en,
            contentsFi: item.contents?.fi || null,
            contentsEn: item.contents?.en || null,
            prices,
            specialLogic: item.special_logic || Prisma.DbNull,
            tags: item.tags || [],
            sortOrder: j,
            categoryId: created.id,
          }
        })

        const result = await tx.menuItem.createMany({ data: items })
        menuItems += result.count
      }

      // settings (fictional demo contact details, open 24/7)
      await tx.settings.createMany({
        data: [
          {
            key: "restaurant_info",
            value: {
              name: "Slicely",
              phone: "+358000000000",
              email: "hello@slicely.example",
              address: "Demokatu 1, 00100 Helsinki",
            },
          },
          // "restaurant_settings" is the key /api/settings reads and the admin updates
          { key: "restaurant_settings", value: { openingHours: OPEN_24_7 } },
        ],
      })

      // kitchen and admin accounts from the environment (also undoes any password change)
      await tx.user.createMany({
        data: [
          { email: accounts.kitchenEmail, passwordHash: kitchenHash, name: "Kitchen", role: "KITCHEN" },
          { email: accounts.adminEmail, passwordHash: adminHash, name: "Admin", role: "ADMIN" },
        ],
      })

      // sample orders so the kitchen's Kanban board is never empty
      await tx.order.createMany({ data: sampleOrders })

      return {
        sharedData: SHARED_DATA_KEYS.length,
        categories: menuData.categories.length,
        menuItems,
        settings: 2,
        users: 2,
        orders: sampleOrders.length,
      }
    },
    { timeout: 30_000, maxWait: 10_000 }
  )
}
