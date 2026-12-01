import { createHash, timingSafeEqual } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { revalidateActiveDiscount, revalidateMenu } from "@/lib/cache"
import { prisma } from "@/lib/prisma"
import { resetDemoData } from "@/lib/demo/resetDemoData"
import { getAccountConfig } from "@/lib/demo/accounts"

// Daily reset of the public demo, called by the Vercel cron in vercel.json.
// Vercel sends "Authorization: Bearer <CRON_SECRET>" when CRON_SECRET is set.
// The daily query also keeps the free Supabase project from pausing.

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

// compares via fixed-length hashes so neither the length nor the content leaks through timing
function secretsMatch(given: string, expected: string): boolean {
  const a = createHash("sha256").update(given).digest()
  const b = createHash("sha256").update(expected).digest()
  return timingSafeEqual(a, b)
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) {
    console.error("reset-demo: CRON_SECRET is not set")
    return NextResponse.json({ error: "Reset is not configured" }, { status: 503 })
  }

  const header = request.headers.get("authorization") ?? ""
  if (!secretsMatch(header, `Bearer ${cronSecret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const accounts = getAccountConfig()
  if (!accounts) {
    console.error("reset-demo: KITCHEN_EMAIL, KITCHEN_PASSWORD, ADMIN_EMAIL or ADMIN_PASSWORD is not set")
    return NextResponse.json({ error: "Reset is not configured" }, { status: 503 })
  }

  try {
    const startedAt = Date.now()
    const summary = await resetDemoData(prisma, accounts)
    // the menu and the active discount are cached; drop them so the restored data shows immediately
    revalidateMenu()
    revalidateActiveDiscount()
    return NextResponse.json({
      ok: true,
      resetAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      ...summary,
    })
  } catch (error) {
    console.error("reset-demo failed:", error)
    return NextResponse.json({ error: "Reset failed" }, { status: 500 })
  }
}
