import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateCategorySchema, validateRequest } from "@/lib/validations";
import { revalidateMenu } from "@/lib/cache";
import { loadPriceFields } from "@/lib/menu-prices-server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const includeItems = searchParams.get("includeItems") === "true";

    if (includeItems) {
      const category = await prisma.category.findUnique({
        where: { id },
        include: {
          items: {
            orderBy: { sortOrder: "asc" },
          },
        },
      });

      if (!category) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }

      // the price inputs the admin item form shows for this category (sizes, meal price...)
      const priceFields = await loadPriceFields(category);
      return NextResponse.json({ ...category, priceFields });
    }

    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json(category);
  } catch (error) {
    console.error("Error fetching category:", error);
    return NextResponse.json(
      { error: "Failed to fetch category" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // check admin authentication
    const auth = await requireAdmin();
    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    //validate request body with Zod
    const validation = validateRequest(updateCategorySchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { nameFi, nameEn, sortOrder } = validation.data;

    const category = await prisma.category.update({
      where: { id },
      data: { nameFi, nameEn, sortOrder },
    });

    revalidateMenu();
    return NextResponse.json(category);
  } catch (error) {
    console.error("Error updating category:", error);
    return NextResponse.json(
      { error: "Failed to update category" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // check admin authentication
    const auth = await requireAdmin();
    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const { id } = await params;

    //this will also delete all menu items in the category (cascade) 
    await prisma.category.delete({
      where: { id },
    });

    revalidateMenu();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting category:", error);
    return NextResponse.json(
      { error: "Failed to delete category" },
      { status: 500 }
    );
  }
}
