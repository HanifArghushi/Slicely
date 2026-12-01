// Sample orders for the public demo, used by the seed (and later the daily reset route)
// so the kitchen's Kanban board always has something in the Pending and Ready columns.
// Item names, categories and base prices are read from the demo menu so they stay in sync.
// Uses relative imports only, because prisma/seed.ts runs outside Next.js (no "@/" alias).

import type { Prisma } from "@prisma/client"
import menuData from "../../data/menu.json"

type Bilingual = { fi: string; en: string }

interface MenuJsonItem {
  id: string
  name: Bilingual
  price?: number
  meal_price?: number
  prices?: Record<string, number>
  base_prices?: Record<string, number>
}

interface SampleCartItem {
  cartItemId: string
  itemId: string
  categoryId: string
  name: Bilingual
  quantity: number
  size?: { id: string; name: Bilingual }
  quantityOption?: { quantity: number; price: number }
  glutenFree?: boolean
  extraMeat?: boolean
  selectedToppings?: string[]
  extraToppings?: string[]
  spices?: string[]
  isMeal?: boolean
  mealDrink?: string
  mealPriceAddition?: number
  side?: { id: string; name: Bilingual; price: number }
  specialInstructions?: string
  basePrice: number
  unitPrice: number
  totalPrice: number
}

function findItem(itemId: string): { item: MenuJsonItem; categoryId: string } {
  for (const category of menuData.categories) {
    const item = (category.items as MenuJsonItem[]).find(i => i.id === itemId)
    if (item) return { item, categoryId: category.category_id }
  }
  throw new Error(`Sample order refers to unknown menu item "${itemId}"`)
}

function sizeName(sizeKey: "pizza_sizes" | "signature_pizza_sizes" | "drink_sizes", sizeId: string): Bilingual {
  const sizes = menuData.shared_data[sizeKey] as Record<string, { name: Bilingual }>
  const size = sizes[sizeId]
  if (!size) throw new Error(`Unknown size "${sizeId}" in ${sizeKey}`)
  return size.name
}

const round = (n: number) => Math.round(n * 100) / 100

interface LineOptions {
  quantity?: number
  size?: { key: "pizza_sizes" | "signature_pizza_sizes" | "drink_sizes"; id: string }
  quantityOption?: { quantity: number; price: number }
  extras?: number // sum of add-on prices per unit (toppings, modifiers, meal, side)
  fields?: Partial<SampleCartItem>
}

function line(n: number, itemId: string, opts: LineOptions = {}): SampleCartItem {
  const { item, categoryId } = findItem(itemId)
  const quantity = opts.quantity ?? 1

  let basePrice: number
  if (opts.quantityOption) {
    basePrice = opts.quantityOption.price
  } else if (opts.size) {
    const table = item.base_prices ?? item.prices ?? {}
    basePrice = table[opts.size.id]
    if (basePrice === undefined) throw new Error(`No price for size "${opts.size.id}" on ${itemId}`)
  } else if (item.price !== undefined) {
    basePrice = item.price
  } else {
    throw new Error(`Cannot work out a base price for ${itemId}`)
  }

  const unitPrice = round(basePrice + (opts.extras ?? 0))

  return {
    cartItemId: `demo-${n}`,
    itemId,
    categoryId,
    name: item.name,
    quantity,
    ...(opts.size ? { size: { id: opts.size.id, name: sizeName(opts.size.key, opts.size.id) } } : {}),
    ...(opts.quantityOption ? { quantityOption: opts.quantityOption } : {}),
    ...opts.fields,
    basePrice,
    unitPrice,
    totalPrice: round(unitPrice * quantity),
  }
}

function mealAddition(itemId: string): number {
  const { item } = findItem(itemId)
  if (item.price === undefined || item.meal_price === undefined) {
    throw new Error(`${itemId} has no meal price`)
  }
  return round(item.meal_price - item.price)
}

function order(
  base: Omit<Prisma.OrderCreateManyInput, "items" | "subtotal" | "total">,
  items: SampleCartItem[]
): Prisma.OrderCreateManyInput {
  const subtotal = round(items.reduce((sum, i) => sum + i.totalPrice, 0))
  return {
    ...base,
    items: items as unknown as Prisma.InputJsonValue,
    subtotal,
    total: subtotal,
  }
}

// builds the sample orders with timestamps relative to `now`, so they always look recent
export function buildSampleOrders(now: Date = new Date()): Prisma.OrderCreateManyInput[] {
  const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000)
  const minutesAhead = (m: number) => new Date(now.getTime() + m * 60_000)

  const buildYourOwnExtra = 1.2 // pz_build_your_own special_logic extra_price_per_unit (5th topping)
  const extraMeat = 3.5 // extra_meat price in menu.json
  const sidePrice = 4.5 // sd_nuggets price_per_side in menu.json
  const wingsMeal = 3.9 // wings meal_option price_addition in menu.json

  return [
    // ---------- Pending ----------
    order(
      {
        customerName: "Testi Testinen",
        customerPhone: "+358 00 000 0001",
        customerEmail: null,
        status: "PENDING",
        language: "fi",
        createdAt: minutesAgo(2),
      },
      [
        // Build Your Own: 4 toppings are free, each further chosen topping costs extra
        // (it never uses extraToppings; that list is for the other pizzas)
        line(1, "pz_build_your_own", {
          size: { key: "pizza_sizes", id: "normal" },
          extras: buildYourOwnExtra,
          fields: {
            selectedToppings: ["Kinkku", "Ananas", "Herkkusieni", "Mozzarella", "Jalapeno"],
            spices: ["Oregano"],
          },
        }),
        line(2, "dr_cola", { size: { key: "drink_sizes", id: "small" } }),
      ]
    ),
    order(
      {
        customerName: "Demo Customer",
        customerPhone: "+358 00 000 0002",
        customerEmail: "demo.customer@slicely.example",
        status: "PENDING",
        language: "en",
        createdAt: minutesAgo(5),
        specialInstructions: "Please ring the bell twice (demo order).",
      },
      [
        line(3, "bg_cheese", {
          extras: mealAddition("bg_cheese"),
          fields: { isMeal: true, mealDrink: "Cola Zero", mealPriceAddition: mealAddition("bg_cheese") },
        }),
        line(4, "wg_buffalo", {
          quantityOption: { quantity: 12, price: 13.9 },
          extras: wingsMeal,
          fields: { isMeal: true, mealDrink: "Orange Soda", mealPriceAddition: wingsMeal },
        }),
      ]
    ),

    // No "In Progress" (ACCEPTED) samples on purpose: their prep timers would run out minutes
    // after the nightly reset and show "Overdue" all day. Accept a Pending order during a
    // demo instead, so the countdown starts fresh.
    order(
      {
        customerName: "Matti Esimerkki",
        customerPhone: "+358 00 000 0003",
        customerEmail: null,
        status: "PENDING",
        language: "fi",
        createdAt: minutesAgo(14),
      },
      [
        line(5, "sg_smokehouse", { size: { key: "signature_pizza_sizes", id: "family" } }),
        line(6, "pz_four_cheese", {
          size: { key: "pizza_sizes", id: "normal" },
          extras: 2.5, // gluten_free_base
          fields: { glutenFree: true },
        }),
        line(7, "dr_cola", { size: { key: "drink_sizes", id: "large" } }),
      ]
    ),
    order(
      {
        customerName: "Jane Placeholder",
        customerPhone: "+358 00 000 0004",
        customerEmail: null,
        status: "READY",
        language: "en",
        createdAt: minutesAgo(30),
        acceptedAt: minutesAgo(28),
        readyAt: minutesAgo(12),
        prepTime: 15,
      },
      [
        line(8, "gp_kebab_fries", { extras: extraMeat, fields: { extraMeat: true } }),
        line(9, "wr_chicken", { quantity: 2 }),
      ]
    ),

    // ---------- Ready ----------
    order(
      {
        customerName: "Liisa Malli",
        customerPhone: "+358 00 000 0005",
        customerEmail: null,
        status: "READY",
        language: "fi",
        createdAt: minutesAgo(35),
        acceptedAt: minutesAgo(33),
        readyAt: minutesAgo(6),
        prepTime: 25,
      },
      [
        line(10, "sd_nuggets", {
          quantityOption: { quantity: 9, price: 8.9 },
          extras: sidePrice,
          fields: {
            side: { id: "french_fries", name: { fi: "Ranskalaiset", en: "French Fries" }, price: sidePrice },
          },
        }),
        line(11, "fl_bowl"),
      ]
    ),

    // ---------- Pre-order (shows the purple "scheduled" badge) ----------
    order(
      {
        customerName: "John Sample",
        customerPhone: "+358 00 000 0006",
        customerEmail: null,
        status: "PENDING",
        language: "en",
        createdAt: minutesAgo(20),
        isPreOrder: true,
        preOrderDateTime: minutesAhead(120),
      },
      [
        line(12, "pz_salami_funghi", { size: { key: "pizza_sizes", id: "family" } }),
        line(13, "sd_fries", { quantity: 2 }),
      ]
    ),
  ]
}
