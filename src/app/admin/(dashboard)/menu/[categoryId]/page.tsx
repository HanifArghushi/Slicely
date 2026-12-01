"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button, Loading } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";
import MenuItemForm from "../MenuItemForm";
import { isPricedByOptions, type PriceField } from "@/lib/menu-prices";

const translations = {
  fi: {
    back: "← Takaisin",
    addItem: "Lisää tuote",
    edit: "Muokkaa",
    active: "Aktiivinen",
    inactive: "Piilotettu",
    pricedByOptions: "Hinnat valinnoittain",
    noItems: "Ei tuotteita",
    error: "Tuotteiden lataus epäonnistui",
    show: "Näytä",
    hide: "Piilota",
  },
  en: {
    back: "← Back",
    addItem: "Add Item",
    edit: "Edit",
    active: "Active",
    inactive: "Hidden",
    pricedByOptions: "Priced per option",
    noItems: "No items",
    error: "Failed to load items",
    show: "Show",
    hide: "Hide",
  },
};

// menuItem interface matching Prisma schema (id is cuid string, not number)
interface MenuItem {
  id: string;
  nameFi: string;
  nameEn: string;
  contentsFi?: string | null;
  contentsEn?: string | null;
  prices: Record<string, number>;
  specialLogic?: unknown;
  isAvailable: boolean;
  sortOrder: number;
}

// category interface matching Prisma schema (id is cuid string, not number)
interface Category {
  id: string;
  nameFi: string;
  nameEn: string;
  type: string;
  items: MenuItem[];
  priceFields: PriceField[];
}

export default function CategoryItemsPage() {
  const params = useParams();
  const categoryId = params.categoryId as string;
  const [category, setCategory] = useState<Category | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const { language } = useLanguageStore();
  const t = translations[language];

  const fetchCategory = useCallback(async () => {
    try {
      const response = await fetch(`/api/categories/${categoryId}?includeItems=true`);
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setCategory(data);
    } catch {
      setError(t.error);
    } finally {
      setIsLoading(false);
    }
  }, [categoryId, t.error]);

  useEffect(() => {
    fetchCategory();
  }, [fetchCategory]);

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setShowForm(true);
  };

  const handleAdd = () => {
    setEditingItem(null);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingItem(null);
  };

  const handleFormSuccess = () => {
    handleFormClose();
    fetchCategory();
  };

  const toggleAvailable = async (item: MenuItem) => {
    try {
      await fetch(`/api/menu-items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      fetchCategory();
    } catch (error) {
      console.error("Failed to toggle:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loading />
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/menu" className="text-red-600 hover:underline">
          {t.back}
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
        <h2 className="text-xl sm:text-2xl font-bold">
          {language === "fi" ? category.nameFi : category.nameEn}
        </h2>
        <Button onClick={handleAdd} className="w-full sm:w-auto">{t.addItem}</Button>
      </div>

      {category.items.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
          {t.noItems}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md divide-y">
          {category.items
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-3"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-medium text-gray-900">
                      {language === "fi" ? item.nameFi : item.nameEn}
                    </h3>
                    <span
                      className={`px-2 py-0.5 text-xs rounded-full ${
                        item.isAvailable
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {item.isAvailable ? t.active : t.inactive}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">
                    {isPricedByOptions(category.type, item.specialLogic)
                      ? t.pricedByOptions
                      : category.priceFields
                          .filter((f) => typeof item.prices?.[f.key] === "number")
                          .map((f) =>
                            category.priceFields.length > 1
                              ? `${language === "fi" ? f.nameFi : f.nameEn} €${item.prices[f.key].toFixed(2)}`
                              : `€${item.prices[f.key].toFixed(2)}`
                          )
                          .join(" · ")}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleAvailable(item)}
                    className="flex-1 sm:flex-none"
                  >
                    {item.isAvailable ? t.hide : t.show}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(item)}
                    className="flex-1 sm:flex-none"
                  >
                    {t.edit}
                  </Button>
                </div>
              </div>
            ))}
        </div>
      )}

      {showForm && (
        <MenuItemForm
          categoryId={categoryId}
          categoryType={category?.type ?? ""}
          priceFields={category?.priceFields ?? []}
          item={editingItem}
          onClose={handleFormClose}
          onSuccess={handleFormSuccess}
        />
      )}
    </div>
  );
}
