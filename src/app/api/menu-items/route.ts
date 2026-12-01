import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { createMenuItemSchema, validateRequest } from "@/lib/validations";
import { revalidateMenu } from "@/lib/cache";
import { checkPrices } from "@/lib/menu-prices";
import { loadPriceFields } from "@/lib/menu-prices-server";

export async function POST(request: NextRequest) {
  try {
    //check admin authentication
    const auth = await requireAdmin();
    if (!auth.authenticated) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const body = await request.json();

    //validate request body with Zod
    const validation = validateRequest(createMenuItemSchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { categoryId, nameFi, nameEn, contentsFi, contentsEn, prices: inputPrices, sortOrder } = validation.data;

    // the price keys a new item needs depend on its category (sizes, meal price, single price)
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }
    const fields = await loadPriceFields(category);
    const priceCheck = checkPrices(inputPrices, fields, !!category.sizeOptions);
    if (!priceCheck.ok) {
      return NextResponse.json({ error: priceCheck.errorEn, errorFi: priceCheck.errorFi }, { status: 400 });
    }

    // generate a unique itemId for the new menu item
    const itemId = `item_${Date.now()}`;

    const menuItem = await prisma.menuItem.create({
      data: {
        itemId,
        nameFi,
        nameEn,
        contentsFi,
        contentsEn,
        prices: priceCheck.prices,
        sortOrder,
        category: {
          connect: { id: categoryId },
        },
      },
    });

    revalidateMenu();
    return NextResponse.json(menuItem, { status: 201 });
  } catch (error) {
    console.error("Error creating menu item:", error);
    return NextResponse.json(
      { error: "Failed to create menu item" },
      { status: 500 }
    );
  }
}
