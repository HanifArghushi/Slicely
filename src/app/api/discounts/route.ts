import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidateActiveDiscount } from "@/lib/cache";

// GET, list all discounts (admin only).
// The public active discount is served by the cached /api/discounts/active route.
export async function GET() {
  try {
    // Admin endpoint, list all discounts
    const session = await auth();

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const discounts = await prisma.discount.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(discounts);
  } catch (error) {
    console.error("Error fetching discounts:", error);
    return NextResponse.json(
      { error: "Failed to fetch discounts" },
      { status: 500 }
    );
  }
}

// POST, create a new discount
export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { nameFi, nameEn, percentage, startDate, endDate, isActive, categoryIds } = body;

    if (!nameFi || !nameEn || !percentage || !startDate || !endDate) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const discount = await prisma.discount.create({
      data: {
        nameFi,
        nameEn,
        percentage: parseInt(percentage),
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        isActive: isActive ?? true,
        categoryIds: categoryIds || [],
      },
    });

    revalidateActiveDiscount();
    return NextResponse.json(discount, { status: 201 });
  } catch (error) {
    console.error("Error creating discount:", error);
    return NextResponse.json(
      { error: "Failed to create discount" },
      { status: 500 }
    );
  }
}
