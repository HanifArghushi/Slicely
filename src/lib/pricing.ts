import { prisma } from "@/lib/prisma"
import type { z } from "zod"
import type { orderItemSchema } from "@/lib/validations"

/**
 * Server-side order pricing.
 *
 * The browser sends its own prices with every order, but those can be edited by anyone.
 * Here we recalculate every item from the database, using the same rules as MenuItemModal,
 * and reject options the dish doesn't offer. The order is saved with these numbers only.
 */

type OrderItemInput = z.infer<typeof orderItemSchema>

// a bilingual error that the checkout page can show to the customer
export class PricingError extends Error {
  constructor(
    public messageEn: string,
    public messageFi: string,
    public status: number = 400
  ) {
    super(messageEn)
  }
}

type Prices = Record<string, number>
type QuantityOption = { quantity: number; price: number }
type SizeSelectionOption = { id: string; name: { fi: string; en: string }; price: number }
type SpecialLogic = {
  type?: string
  free_count?: number
  extra_price_per_unit?: number
  quantity_options?: QuantityOption[]
  size_options?: SizeSelectionOption[]
  side_options?: { price_per_side: number; sides: { id: string; name: { fi: string; en: string } }[] }
}
type ModifierDefinitions = {
  extra_topping?: { price_per_unit?: number }
  gluten_free_base?: { price?: number }
  extra_meat?: { price?: number }
}

// round to whole cents so floating point noise never reaches the database
const toCents = (value: number) => Math.round(value * 100) / 100

const invalidItem = (name: string) =>
  new PricingError(
    `"${name}" has an option that isn't available. Please remove it from your cart and add it again.`,
    `Tuotteessa "${name}" on valinta, jota ei ole saatavilla. Poista tuote ostoskorista ja lisää se uudelleen.`
  )

export interface PricedOrder {
  items: OrderItemInput[]
  subtotal: number
  total: number
  discountId: string | null
  discountName: string | null
  discountPercent: number | null
  discountAmount: number | null
}

export async function priceOrder(
  inputItems: OrderItemInput[],
  language: "fi" | "en"
): Promise<PricedOrder> {
  const itemIds = [...new Set(inputItems.map((i) => i.itemId))]

  const [menuItems, sharedRows] = await Promise.all([
    prisma.menuItem.findMany({
      where: { itemId: { in: itemIds } },
      include: { category: true },
    }),
    prisma.sharedData.findMany({
      where: { key: { in: ["modifier_definitions", "pizza_toppings_list", "standard_drinks_list"] } },
    }),
  ])

  const menuById = new Map(menuItems.map((m) => [m.itemId, m]))
  const shared = Object.fromEntries(sharedRows.map((r) => [r.key, r.data]))
  const modifiers = (shared.modifier_definitions || {}) as ModifierDefinitions
  const toppingListLength = Array.isArray(shared.pizza_toppings_list) ? shared.pizza_toppings_list.length : 0
  const drinks = Array.isArray(shared.standard_drinks_list) ? (shared.standard_drinks_list as string[]) : []

  const pricedItems = inputItems.map((input) => {
    const menuItem = menuById.get(input.itemId)
    if (!menuItem || !menuItem.isAvailable || !menuItem.category.isActive) {
      const name = language === "fi" ? input.name.fi : input.name.en
      throw new PricingError(
        `"${name}" is no longer available. Please remove it from your cart.`,
        `"${name}" ei ole enää saatavilla. Poista se ostoskorista.`
      )
    }

    const category = menuItem.category
    const name = language === "fi" ? menuItem.nameFi : menuItem.nameEn
    const prices = menuItem.prices as Prices
    const logic = (menuItem.specialLogic || {}) as SpecialLogic
    const mealOption = (category.mealOption || {}) as { price_addition?: number }
    const refs = category.modifierRefs || []

    const isQuantitySelection = category.type === "quantity_selection"
    const isQuantityWithSides = logic.type === "quantity_with_sides"
    const isSizeSelection = logic.type === "size_selection"
    const isToppingSelection = logic.type === "topping_selection"
    const isBurgerWithMeal = category.type === "burger_with_meals" && prices.meal !== undefined
    const hasSizes = !!category.sizeOptions

    // start from what the customer sent, then overwrite every price with the server's value
    const item: OrderItemInput = {
      ...input,
      categoryId: category.categoryId,
      name: { fi: menuItem.nameFi, en: menuItem.nameEn },
    }

    // 1. base price
    let basePrice: number

    if (isQuantitySelection || isQuantityWithSides) {
      const option = (logic.quantity_options || []).find((o) => o.quantity === input.quantityOption?.quantity)
      if (!option) throw invalidItem(name)
      item.quantityOption = { quantity: option.quantity, price: option.price }
      basePrice = option.price

      if (isQuantitySelection && input.isMeal) {
        if (mealOption.price_addition === undefined) throw invalidItem(name)
        basePrice += mealOption.price_addition
        item.mealPriceAddition = mealOption.price_addition
      }

      if (isQuantityWithSides && input.side) {
        const sideOptions = logic.side_options
        const side = sideOptions?.sides.find((s) => s.id === input.side?.id)
        if (!sideOptions || !side) throw invalidItem(name)
        basePrice += sideOptions.price_per_side
        item.side = { id: side.id, name: side.name, price: sideOptions.price_per_side }
      } else if (input.side) {
        throw invalidItem(name)
      }
    } else if (isSizeSelection) {
      const option = (logic.size_options || []).find((o) => o.id === input.sizeSelection?.id)
      if (!option) throw invalidItem(name)
      item.sizeSelection = { id: option.id, name: option.name, price: option.price }
      basePrice = option.price
    } else if (isBurgerWithMeal) {
      const plainPrice = Object.entries(prices).find(([key]) => key !== "meal")?.[1] ?? 0
      basePrice = input.isMeal ? prices.meal : plainPrice
      if (input.isMeal) item.mealPriceAddition = toCents(prices.meal - plainPrice)
    } else if (hasSizes) {
      const sizeId = input.size?.id
      if (!sizeId || typeof prices[sizeId] !== "number") throw invalidItem(name)
      basePrice = prices[sizeId]
    } else if (typeof prices.default === "number") {
      basePrice = prices.default
    } else {
      throw invalidItem(name)
    }

    // a meal needs a drink from the drinks list, and only meal-capable items can be meals
    if (input.isMeal) {
      const mealAllowed = isBurgerWithMeal || (isQuantitySelection && mealOption.price_addition !== undefined)
      if (!mealAllowed || !input.mealDrink || !drinks.includes(input.mealDrink)) throw invalidItem(name)
    } else {
      delete item.mealPriceAddition
      delete item.mealDrink
    }

    // 2. modifiers on top of the base price
    let unitPrice = basePrice

    if (input.glutenFree) {
      const allowed = refs.includes("gluten_free_base") && input.size?.id === "normal"
      if (!allowed) throw invalidItem(name)
      unitPrice += modifiers.gluten_free_base?.price || 0
    }

    const extraToppings = input.extraToppings || []
    if (extraToppings.length > 0) {
      const allowed = category.type === "sized_pizza" && refs.includes("extra_topping") && !isToppingSelection
      if (!allowed || extraToppings.length > toppingListLength) throw invalidItem(name)
      unitPrice += extraToppings.length * (modifiers.extra_topping?.price_per_unit || 0)
    }

    const chosenToppings = input.selectedToppings || []
    if (isToppingSelection) {
      const freeCount = logic.free_count ?? 4
      if (chosenToppings.length < freeCount || chosenToppings.length > toppingListLength) throw invalidItem(name)
      unitPrice += Math.max(0, chosenToppings.length - freeCount) * (logic.extra_price_per_unit ?? 0)
    } else if (chosenToppings.length > 0) {
      throw invalidItem(name)
    }

    if (input.extraMeat) {
      if (!refs.includes("extra_meat")) throw invalidItem(name)
      unitPrice += modifiers.extra_meat?.price || 0
    }

    item.basePrice = toCents(basePrice)
    item.unitPrice = toCents(unitPrice)
    item.totalPrice = toCents(unitPrice * input.quantity)
    return item
  })

  const subtotal = toCents(pricedItems.reduce((sum, i) => sum + i.totalPrice, 0))

  // 3. discount: use the discount that is active right now, not the one the browser claims
  const now = new Date()
  const discount = await prisma.discount.findFirst({
    where: { isActive: true, startDate: { lte: now }, endDate: { gte: now } },
    orderBy: { percentage: "desc" },
  })

  let discountAmount = 0
  if (discount) {
    const eligible =
      discount.categoryIds.length === 0
        ? subtotal
        : pricedItems
            .filter((i) => discount.categoryIds.includes(i.categoryId))
            .reduce((sum, i) => sum + i.totalPrice, 0)
    discountAmount = toCents((eligible * discount.percentage) / 100)
  }

  return {
    items: pricedItems,
    subtotal,
    total: toCents(subtotal - discountAmount),
    discountId: discount?.id ?? null,
    discountName: discount ? (language === "fi" ? discount.nameFi : discount.nameEn) : null,
    discountPercent: discount?.percentage ?? null,
    discountAmount: discount ? discountAmount : null,
  }
}
