import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// cache this route for 1 hour, so the database is read at most about once an hour for the menu.
// Admin menu changes (and the daily demo reset) call revalidatePath("/api/menu"),
// so customers see those changes on their next page load.
export const revalidate = 3600

export async function GET() {
  try {
    // we fetch all active categories with their available items
    const categories = await prisma.category.findMany({
      where: {
        isActive: true,
      },
      include: {
        items: {
          where: {
            isAvailable: true,
          },
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
      orderBy: {
        sortOrder: 'asc',
      },
    })

    // Fetching shared data
    // menu backups live in the same table as full menu copies; never send them to customers
    const sharedDataRecords = await prisma.sharedData.findMany({
      where: { NOT: { key: { startsWith: "menu_backup_" } } },
    })
    
    // now we convert shared data array to object
    const sharedData: Record<string, unknown> = {}
    for (const record of sharedDataRecords) {
      sharedData[record.key] = record.data
    }

    return NextResponse.json({
      categories,
      sharedData,
    })
  } catch (error) {
    console.error('Error fetching menu:', error)
    return NextResponse.json(
      { error: 'Failed to fetch menu' },
      { status: 500 }
    )
  }
}
