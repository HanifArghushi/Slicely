"use client";

import { useLanguageStore } from "@/store/languageStore";
import OrderDashboard from "./OrderDashboard";

const translations = {
  fi: { orders: "Tilaukset" },
  en: { orders: "Orders" },
};

export default function KitchenBoardPage() {
  const { language } = useLanguageStore();
  const t = translations[language];

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">{t.orders}</h2>
      <OrderDashboard />
    </div>
  );
}
