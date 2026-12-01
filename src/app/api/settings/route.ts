import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const SETTINGS_KEY = "restaurant_settings";

interface OpeningHoursSettings {
  openingHours: Record<string, { open: string; close: string; closed: boolean }>;
}

// the demo restaurant is open 24/7 so reviewers can order at any time
const ALL_DAY = { open: "00:00", close: "23:59", closed: false };

const defaultSettings: OpeningHoursSettings = {
  openingHours: {
    monday: ALL_DAY,
    tuesday: ALL_DAY,
    wednesday: ALL_DAY,
    thursday: ALL_DAY,
    friday: ALL_DAY,
    saturday: ALL_DAY,
    sunday: ALL_DAY,
  },
};

export async function GET() {
  try {
    const settings = await prisma.settings.findUnique({
      where: { key: SETTINGS_KEY },
    });

    if (settings) {
      return NextResponse.json(settings.value);
    }

    return NextResponse.json(defaultSettings);
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    // check admin auth
    const session = await auth();

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // upsert settings
    const settings = await prisma.settings.upsert({
      where: { key: SETTINGS_KEY },
      update: { value: body },
      create: { key: SETTINGS_KEY, value: body },
    });

    return NextResponse.json(settings.value);
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
