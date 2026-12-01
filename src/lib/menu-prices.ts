// Which prices a menu item has, and how to check them.
// Shared by the admin item form (browser) and the menu item API routes (server), so this file
// must not import Prisma or anything server-only.
//
// MenuItem.prices is a JSON object whose keys depend on the category:
// - sized categories (category.sizeOptions set): one key per size id, e.g. { normal: 12.9, family: 21.5 };
//   a size without a price is simply not offered for that item
// - burger_with_meals: { default: 11.9, meal: 15.3 } ("meal" optional)
// - everything else: { default: 11.9 }
// Items whose prices live in specialLogic (quantity options, sides, size_selection) have no
// editable prices here.

export interface PriceField {
  key: string
  nameFi: string
  nameEn: string
  required: boolean
}

export type SizeTable = Record<string, { name: { fi: string; en: string }; order: number }>

export const MAX_ITEM_PRICE = 1000

const OPTION_PRICED_LOGIC = ["quantity_selection", "quantity_with_sides", "size_selection"]

// true when the item's prices are part of its options and can't be edited as plain prices
export function isPricedByOptions(categoryType: string, specialLogic: unknown): boolean {
  if (categoryType === "quantity_selection") return true
  const type = (specialLogic as { type?: string } | null)?.type
  return typeof type === "string" && OPTION_PRICED_LOGIC.includes(type)
}

// the price inputs an item in this category has
export function buildPriceFields(
  category: { type: string; sizeOptions: string | null },
  sizeTable: SizeTable | null
): PriceField[] {
  if (category.sizeOptions) {
    if (!sizeTable) return []
    return Object.entries(sizeTable)
      .sort(([, a], [, b]) => a.order - b.order)
      .map(([key, size]) => ({ key, nameFi: size.name.fi, nameEn: size.name.en, required: false }))
  }
  if (category.type === "burger_with_meals") {
    return [
      { key: "default", nameFi: "Hinta", nameEn: "Price", required: true },
      { key: "meal", nameFi: "Ateriahinta", nameEn: "Meal price", required: false },
    ]
  }
  return [{ key: "default", nameFi: "Hinta", nameEn: "Price", required: true }]
}

export type PriceCheck =
  | { ok: true; prices: Record<string, number> }
  | { ok: false; errorEn: string; errorFi: string }

// checks a full prices object against the fields of the item's category
export function checkPrices(input: Record<string, number>, fields: PriceField[], isSized: boolean): PriceCheck {
  const allowed = new Map(fields.map((f) => [f.key, f]))
  const prices: Record<string, number> = {}

  for (const [key, value] of Object.entries(input)) {
    if (!allowed.has(key)) {
      return { ok: false, errorEn: `Unknown price "${key}" for this category.`, errorFi: `Tuntematon hinta "${key}" tälle kategorialle.` }
    }
    if (!Number.isFinite(value) || value < 0 || value > MAX_ITEM_PRICE) {
      return { ok: false, errorEn: `Prices must be between 0 and ${MAX_ITEM_PRICE} €.`, errorFi: `Hintojen on oltava välillä 0-${MAX_ITEM_PRICE} €.` }
    }
    prices[key] = Math.round(value * 100) / 100
  }

  for (const field of fields) {
    if (field.required && prices[field.key] === undefined) {
      return { ok: false, errorEn: `"${field.nameEn}" is required.`, errorFi: `"${field.nameFi}" on pakollinen.` }
    }
  }

  if (isSized && Object.keys(prices).length === 0) {
    return { ok: false, errorEn: "Give a price for at least one size.", errorFi: "Anna hinta vähintään yhdelle koolle." }
  }

  return { ok: true, prices }
}
