import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// Public: the currently active discount (or null), used by the discount banner and the cart.
// Cached for 60 seconds, so however many visitors there are, the database is asked at most
// about once a minute. Admin discount changes call revalidateActiveDiscount() to refresh it
// immediately; start and end times take effect within a minute.
export const revalidate = 60

export async function GET() {
  try {
    const now = new Date()
    const activeDiscount = await prisma.discount.findFirst({
      where: {
        isActive: true,
        startDate: { lte: now },
        endDate: { gte: now },
      },
      orderBy: { percentage: "desc" }, // highest discount if several overlap
    })
    return NextResponse.json(activeDiscount)
  } catch (error) {
    console.error("Error fetching active discount:", error)
    return NextResponse.json({ error: "Failed to fetch active discount" }, { status: 500 })
  }
}
