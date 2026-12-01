import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { updateMenuItemSchema, validateRequest } from "@/lib/validations";
import { revalidateMenu } from "@/lib/cache";
import { checkPrices, isPricedByOptions } from "@/lib/menu-prices";
import { loadPriceFields } from "@/lib/menu-prices-server";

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

    // validate request body with Zod
    const validation = validateRequest(updateMenuItemSchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { categoryId, prices, nameFi, nameEn, contentsFi, contentsEn, sortOrder, isAvailable } = validation.data;
    
    const updateData: Record<string, unknown> = {};
    
    if (nameFi !== undefined) updateData.nameFi = nameFi;
    if (nameEn !== undefined) updateData.nameEn = nameEn;
    if (contentsFi !== undefined) updateData.contentsFi = contentsFi;
    if (contentsEn !== undefined) updateData.contentsEn = contentsEn;
    if (sortOrder !== undefined) updateData.sortOrder = sortOrder;
    if (isAvailable !== undefined) updateData.isAvailable = isAvailable;
    
    // prices: only replaced when sent, and only after checking them against the item's category
    // (a single price must never overwrite a size table or a meal price)
    if (prices !== undefined) {
      const existing = await prisma.menuItem.findUnique({ where: { id }, include: { category: true } });
      if (!existing) {
        return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
      }
      const category = categoryId && categoryId !== existing.categoryId
        ? await prisma.category.findUnique({ where: { id: categoryId } })
        : existing.category;
      if (!category) {
        return NextResponse.json({ error: "Category not found" }, { status: 404 });
      }
      if (isPricedByOptions(category.type, existing.specialLogic)) {
        return NextResponse.json(
          {
            error: "This item's prices are part of its options and can't be edited here.",
            errorFi: "Tämän tuotteen hinnat kuuluvat sen valintoihin, eikä niitä voi muokata täällä.",
          },
          { status: 400 }
        );
      }
      const fields = await loadPriceFields(category);
      const priceCheck = checkPrices(prices, fields, !!category.sizeOptions);
      if (!priceCheck.ok) {
        return NextResponse.json({ error: priceCheck.errorEn, errorFi: priceCheck.errorFi }, { status: 400 });
      }
      updateData.prices = priceCheck.prices;
    }
    
    // Handle category relation
    if (categoryId) {
      updateData.category = { connect: { id: categoryId } };
    }

    const menuItem = await prisma.menuItem.update({
      where: { id },
      data: updateData,
    });

    revalidateMenu();
    return NextResponse.json(menuItem);
  } catch (error) {
    console.error("Error updating menu item:", error);
    return NextResponse.json(
      { error: "Failed to update menu item" },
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

    await prisma.menuItem.delete({
      where: { id },
    });

    revalidateMenu();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting menu item:", error);
    return NextResponse.json(
      { error: "Failed to delete menu item" },
      { status: 500 }
    );
  }
}
