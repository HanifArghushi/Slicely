"use client";

import { useEffect, useState } from "react";
import { Loading } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";

const translations = {
  fi: {
    todayOrders: "Tämän päivän tilaukset",
    todayRevenue: "Tämän päivän myynti",
    upcomingPreOrders: "Tulevat ennakkotilaukset",
    error: "Tilastojen lataus epäonnistui",
  },
  en: {
    todayOrders: "Today's Orders",
    todayRevenue: "Today's Revenue",
    upcomingPreOrders: "Upcoming Pre-orders",
    error: "Failed to load statistics",
  },
};

interface Stats {
  todayOrderCount: number;
  todayRevenue: number;
  statusCounts: Record<string, number>;
  upcomingPreOrders: number;
}

export default function StatCards() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const { language } = useLanguageStore();
  const t = translations[language];

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // I removed statics from admin panel and now only the kitchen portal has stats
        // so we don't need the /admin/stats endpoint anymore
        const response = await fetch("/api/stats");
        if (!response.ok) throw new Error("Failed to fetch");
        const data = await response.json();
        setStats(data);
      } catch {
        setError(t.error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [t.error]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loading />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>
    );
  }

  if (!stats) return null;

  return (
    <div className="text-sm text-gray-700 space-y-1">
      <p>{t.todayOrders}: <strong>{stats.todayOrderCount}</strong></p>
      <p>{t.todayRevenue}: <strong>€{stats.todayRevenue.toFixed(2)}</strong></p>
      <p>{t.upcomingPreOrders}: <strong>{stats.upcomingPreOrders}</strong></p>
    </div>
  );
}
