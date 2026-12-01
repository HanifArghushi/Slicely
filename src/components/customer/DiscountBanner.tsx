"use client";

import { useState, useEffect } from "react";
import { useLanguageStore } from "@/store/languageStore";

interface Discount {
  id: string;
  nameFi: string;
  nameEn: string;
  percentage: number;
}

export default function DiscountBanner() {
  const { language } = useLanguageStore();
  const [discount, setDiscount] = useState<Discount | null>(null);

  useEffect(() => {
    const fetchActiveDiscount = async () => {
      try {
        const res = await fetch("/api/discounts/active");
        if (res.ok) {
          const data = await res.json();
          setDiscount(data);
        }
      } catch (error) {
        console.error("Error fetching active discount:", error);
      }
    };

    fetchActiveDiscount();
    // refresh every 5 minutes, skipping while the tab is hidden
    const interval = setInterval(() => {
      if (!document.hidden) fetchActiveDiscount();
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (!discount) return null;

  const discountName = language === "fi" ? discount.nameFi : discount.nameEn;
  const bannerText = `${discountName} – ${discount.percentage}% ${language === "fi" ? "alennus" : "off"}`;

  return (
    <div className="bg-white border-b border-gray-100 py-2 overflow-hidden w-full">
      <div className="marquee-track">
        <span className="marquee-text text-sm font-medium text-red-600">{bannerText}</span>
        <span className="marquee-text text-sm font-medium text-red-600">{bannerText}</span>
      </div>

      <style jsx>{`
        .marquee-track {
          display: flex;
          width: max-content;
          animation: scroll 45s linear infinite;
        }
        .marquee-text {
          padding-right: 100vw;
        }
        @keyframes scroll {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </div>
  );
}
