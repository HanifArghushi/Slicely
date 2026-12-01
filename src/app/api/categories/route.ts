import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createCategorySchema, validateRequest } from "@/lib/validations";
import { revalidateMenu } from "@/lib/cache";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeCount = searchParams.get("includeCount") === "true";

    if (includeCount) {
      const categories = await prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        include: {
          _count: { select: { items: true } },
        },
      });

      return NextResponse.json(categories);
    }

    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json(
      { error: "Failed to fetch categories" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // check admin authentication
    const auth = await requireAdmin();
    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const body = await request.json();

    // validate request body with Zod
    const validation = validateRequest(createCategorySchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { nameFi, nameEn, sortOrder, type } = validation.data;

    // generate a unique categoryId
    const categoryId = `cat_${Date.now()}`;

    const category = await prisma.category.create({
      data: {
        categoryId,
        nameFi,
        nameEn,
        type,
        sortOrder,
      },
    });

    revalidateMenu();
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error("Error creating category:", error);
    return NextResponse.json(
      { error: "Failed to create category" },
      { status: 500 }
    );
  }
}
