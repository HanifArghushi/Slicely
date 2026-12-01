import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { restaurantDateOf, restaurantDayRange } from "@/lib/time";

export async function GET() {
  try {
    // check authorization, allow both ADMIN and KITCHEN
    const session = await auth();
    
    if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "KITCHEN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // "today" is the restaurant's day (Europe/Helsinki), not the server's (UTC on Vercel)
    const { start: today, end: tomorrow } = restaurantDayRange(restaurantDateOf());

    // today's order count
    const todayOrderCount = await prisma.order.count({
      where: {
        createdAt: { gte: today, lt: tomorrow },
      },
    });

    // today's revenue (excluding rejected orders)
    const todayRevenueResult = await prisma.order.aggregate({
      where: {
        createdAt: { gte: today, lt: tomorrow },
        status: { not: "REJECTED" },
      },
      _sum: { total: true },
    });
    const todayRevenue = Number(todayRevenueResult._sum.total) || 0;

    // orders by status 
    const ordersByStatus = await prisma.order.groupBy({
      by: ["status"],
      _count: { id: true },
    });

    const statusCounts: Record<string, number> = {};
    ordersByStatus.forEach((item) => {
      statusCounts[item.status] = item._count.id;
    });

    // Upcoming pre-orders (confirmed pre-orders waiting for pickup time)
    const upcomingPreOrders = await prisma.order.count({
      where: {
        isPreOrder: true,
        preOrderDateTime: {
          gte: new Date(),
        },
        status: {
          in: ["PENDING", "SCHEDULED", "ACCEPTED"],
        },
      },
    });

    // Total orders (all time)
    const totalOrders = await prisma.order.count();

    return NextResponse.json({
      todayOrderCount,
      todayRevenue,
      statusCounts,
      upcomingPreOrders,
      totalOrders,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch statistics" },
      { status: 500 }
    );
  }
}
