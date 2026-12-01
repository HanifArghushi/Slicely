import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireKitchenOrAdmin } from "@/lib/auth"

// Cheap change check for the kitchen board's 10-second polling.
// Returns a short "version" string (order count + newest updatedAt) for the given statuses,
// so the board only downloads the full order list (with item JSON) when something changed.
// This keeps database egress tiny while the board sits open all day.

export const dynamic = "force-dynamic"

const VALID_STATUSES = ["PENDING", "SCHEDULED", "ACCEPTED", "READY", "COMPLETED", "REJECTED", "CANCELLED"] as const
type OrderStatus = (typeof VALID_STATUSES)[number]

export async function GET(request: NextRequest) {
  const auth = await requireKitchenOrAdmin()
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: 401 })
  }

  const statusParam = new URL(request.url).searchParams.get("status")
  const statuses = (statusParam ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is OrderStatus => (VALID_STATUSES as readonly string[]).includes(s))

  try {
    const result = await prisma.order.aggregate({
      where: statuses.length > 0 ? { status: { in: statuses } } : undefined,
      _count: { _all: true },
      _max: { updatedAt: true },
    })

    // any new order, status change or order leaving the set changes the count or the newest updatedAt
    const version = `${result._count._all}:${result._max.updatedAt?.getTime() ?? 0}`
    return NextResponse.json({ version }, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("Error fetching order version:", error)
    return NextResponse.json({ error: "Failed to fetch order version" }, { status: 500 })
  }
}
