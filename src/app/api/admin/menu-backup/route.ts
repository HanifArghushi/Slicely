import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidateMenu } from "@/lib/cache";

// GET -list all backups
export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // List all backups
    const backups = await prisma.sharedData.findMany({
      where: {
        key: { startsWith: "menu_backup_" },
      },
      orderBy: { updatedAt: "desc" },
    });

    const backupList = backups.map((b) => {
      const data = b.data as { categories?: { items?: unknown[] }[]; name?: string } | null;
      const categories = data?.categories || [];
      const itemCount = categories.reduce((sum: number, cat: { items?: unknown[] }) => sum + (cat.items?.length || 0), 0);
      
      return {
        id: b.id,
        key: b.key,
        name: data?.name || b.key.replace("menu_backup_", ""),
        createdAt: b.updatedAt,
        categoryCount: categories.length,
        itemCount,
      };
    });

    return NextResponse.json({ backups: backupList });
  } catch (error) {
    console.error("Error fetching menu backup:", error);
    return NextResponse.json(
      { error: "Failed to fetch menu backup" },
      { status: 500 }
    );
  }
}

// POST - create a backup
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name } = body;

    const backupName = name || new Date().toISOString().split("T")[0];
    const backupKey = `menu_backup_${backupName}`;

    // Get current menu state
    const categories = await prisma.category.findMany({
      include: { items: true },
      orderBy: { sortOrder: "asc" },
    });

    // Save backup with name included in the data
    await prisma.sharedData.upsert({
      where: { key: backupKey },
      update: { data: { name: backupName, categories } },
      create: { key: backupKey, data: { name: backupName, categories } },
    });

    return NextResponse.json({ 
      success: true, 
      backupKey,
      message: `Backup '${backupName}' created successfully` 
    });
  } catch (error) {
    console.error("Error creating menu backup:", error);
    return NextResponse.json(
      { error: "Failed to create menu backup" },
      { status: 500 }
    );
  }
}

// PUT - restore from backup
export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { backupId, backupKey } = body;

    if (!backupId && !backupKey) {
      return NextResponse.json(
        { error: "Backup ID or key is required" },
        { status: 400 }
      );
    }

    // Get backup data - support both ID and key lookup
    const backup = await prisma.sharedData.findFirst({
      where: backupId 
        ? { id: backupId }
        : { key: backupKey },
    });

    if (!backup) {
      return NextResponse.json(
        { error: "Backup not found" },
        { status: 404 }
      );
    }

    const backupData = backup.data as { categories: Record<string, unknown>[]; name?: string };

    // Delete all current categories (cascade deletes items)
    await prisma.category.deleteMany({});

    // Restore categories and items
    for (const category of backupData.categories) {
      // Exclude fields that shouldn't be copied (using _ prefix for intentionally unused)
      const { items: rawItems, id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...categoryData } = category;
      const items = rawItems as Record<string, unknown>[];
      
      await prisma.category.create({
        data: {
          ...categoryData as Parameters<typeof prisma.category.create>[0]['data'],
          items: {
            create: items.map((item) => {
              // exclude fields that shouldn't be copied
              const { id: _itemId, categoryId: _catId, createdAt: _itemCreatedAt, updatedAt: _itemUpdatedAt, ...itemData } = item;
              return itemData as Parameters<typeof prisma.menuItem.create>[0]['data'];
            }),
          },
        },
      });
    }

    revalidateMenu();
    return NextResponse.json({ 
      success: true,
      message: `Menu restored from backup '${backupData.name || backup.key.replace("menu_backup_", "")}'` 
    });
  } catch (error) {
    console.error("Error restoring menu backup:", error);
    return NextResponse.json(
      { error: "Failed to restore menu backup" },
      { status: 500 }
    );
  }
}

// DELETE -delete a backup
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const backupId = searchParams.get("id");
    const backupKey = searchParams.get("key");

    if (!backupId && !backupKey) {
      return NextResponse.json(
        { error: "Backup ID or key is required" },
        { status: 400 }
      );
    }

    //support both ID and key lookup
    if (backupId) {
      await prisma.sharedData.delete({
        where: { id: backupId },
      });
    } else {
      await prisma.sharedData.delete({
        where: { key: backupKey! },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting menu backup:", error);
    return NextResponse.json(
      { error: "Failed to delete menu backup" },
      { status: 500 }
    );
  }
}
