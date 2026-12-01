import { prisma } from "@/lib/prisma"
import { buildPriceFields, type PriceField, type SizeTable } from "@/lib/menu-prices"

// server-only: loads the size table a category refers to and returns its price fields
export async function loadPriceFields(category: { type: string; sizeOptions: string | null }): Promise<PriceField[]> {
  let sizeTable: SizeTable | null = null
  if (category.sizeOptions) {
    const row = await prisma.sharedData.findUnique({ where: { key: category.sizeOptions } })
    sizeTable = (row?.data as SizeTable | undefined) ?? null
  }
  return buildPriceFields(category, sizeTable)
}
