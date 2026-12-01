"use client";

import { useState } from "react";
import { Button, Modal } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";
import { isPricedByOptions, type PriceField } from "@/lib/menu-prices";

const translations = {
  fi: {
    addTitle: "Lisää tuote",
    editTitle: "Muokkaa tuotetta",
    nameFi: "Nimi (suomi)",
    nameEn: "Nimi (englanti)",
    contentsFi: "Sisältö (suomi)",
    contentsEn: "Sisältö (englanti)",
    prices: "Hinnat (€)",
    pricesHint: "Jätä koko tyhjäksi, jos sitä ei myydä tälle tuotteelle.",
    pricedByOptions: "Tämän tuotteen hinnat kuuluvat sen valintoihin (määrät, koot tai lisukkeet), eikä niitä voi muokata täällä.",
    optional: "valinnainen",
    sortOrder: "Järjestys",
    cancel: "Peruuta",
    save: "Tallenna",
    saving: "Tallennetaan...",
    error: "Tallennus epäonnistui",
    delete: "Poista",
    deleting: "Poistetaan...",
    deleteConfirm: "Haluatko varmasti poistaa tämän tuotteen?",
  },
  en: {
    addTitle: "Add Item",
    editTitle: "Edit Item",
    nameFi: "Name (Finnish)",
    nameEn: "Name (English)",
    contentsFi: "Contents (Finnish)",
    contentsEn: "Contents (English)",
    prices: "Prices (€)",
    pricesHint: "Leave a size empty if this item is not sold in that size.",
    pricedByOptions: "This item's prices are part of its options (quantities, sizes or sides) and can't be edited here.",
    optional: "optional",
    sortOrder: "Sort Order",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving...",
    error: "Failed to save",
    delete: "Delete",
    deleting: "Deleting...",
    deleteConfirm: "Are you sure you want to delete this item?",
  },
};

//menuItem interface matching Prisma schema (id is cuid string, not number)
interface MenuItem {
  id: string;
  nameFi: string;
  nameEn: string;
  contentsFi?: string | null;
  contentsEn?: string | null;
  prices: Record<string, number>;
  specialLogic?: unknown;
  sortOrder: number;
}

interface MenuItemFormProps {
  categoryId: string;
  categoryType: string;
  priceFields: PriceField[];
  item: MenuItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function MenuItemForm({
  categoryId,
  categoryType,
  priceFields,
  item,
  onClose,
  onSuccess,
}: MenuItemFormProps) {
  const [nameFi, setNameFi] = useState(item?.nameFi || "");
  const [nameEn, setNameEn] = useState(item?.nameEn || "");
  const [contentsFi, setContentsFi] = useState(item?.contentsFi || "");
  const [contentsEn, setContentsEn] = useState(item?.contentsEn || "");
  // one text input per price key (sizes, default, meal), pre-filled from the item's prices
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      priceFields.map((f) => [f.key, item?.prices?.[f.key] !== undefined ? String(item.prices[f.key]) : ""])
    )
  );
  // items priced through their options (wings, nuggets, platters) keep their prices untouched
  const pricesEditable = !(item && isPricedByOptions(categoryType, item.specialLogic));
  const [sortOrder, setSortOrder] = useState(item?.sortOrder || 0);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const { language } = useLanguageStore();
  const t = translations[language];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const url = item
        ? `/api/menu-items/${item.id}`
        : "/api/menu-items";
      const method = item ? "PATCH" : "POST";

      // empty inputs are left out: an empty size means "not sold in this size"
      const prices: Record<string, number> = {};
      for (const field of priceFields) {
        const raw = priceInputs[field.key]?.trim().replace(",", ".");
        if (raw) prices[field.key] = parseFloat(raw);
      }

      const body: Record<string, unknown> = {
        categoryId,
        nameFi,
        nameEn,
        contentsFi: contentsFi || null,
        contentsEn: contentsEn || null,
        sortOrder,
      };
      if (pricesEditable) body.prices = prices;

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        // show the server's reason (e.g. a missing price) when it gives one
        const data = await response.json().catch(() => null);
        const message = language === "fi" ? data?.errorFi ?? data?.error : data?.error;
        setError(typeof message === "string" ? message : t.error);
        setIsLoading(false);
        return;
      }
      onSuccess();
    } catch {
      setError(t.error);
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    if (!confirm(t.deleteConfirm)) return;
    
    setIsDeleting(true);
    setError("");

    try {
      const response = await fetch(`/api/menu-items/${item.id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete");
      onSuccess();
    } catch {
      setError(t.error);
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={item ? t.editTitle : t.addTitle}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t.nameFi}
            </label>
            <input
              type="text"
              value={nameFi}
              onChange={(e) => setNameFi(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t.nameEn}
            </label>
            <input
              type="text"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t.contentsFi}
          </label>
          <textarea
            value={contentsFi}
            onChange={(e) => setContentsFi(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t.contentsEn}
          </label>
          <textarea
            value={contentsEn}
            onChange={(e) => setContentsEn(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>

        <fieldset>
          <legend className="block text-sm font-medium text-gray-700 mb-1">{t.prices}</legend>
          {pricesEditable ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {priceFields.map((field) => (
                  <label key={field.key} className="block">
                    <span className="block text-xs text-gray-600 mb-1">
                      {language === "fi" ? field.nameFi : field.nameEn}
                      {!field.required && priceFields.length > 1 && field.key === "meal" ? ` (${t.optional})` : ""}
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={priceInputs[field.key] ?? ""}
                      onChange={(e) => setPriceInputs((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      required={field.required}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </label>
                ))}
              </div>
              {priceFields.length > 1 && priceFields.every((f) => !f.required) && (
                <p className="mt-1 text-xs text-gray-500">{t.pricesHint}</p>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-600 bg-gray-50 rounded-md p-3">{t.pricedByOptions}</p>
          )}
        </fieldset>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t.sortOrder}
            </label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Math.max(0, parseInt(e.target.value, 10) || 0))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between gap-3 pt-4 pb-4">
          {item ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleDelete}
              disabled={isDeleting}
              className="text-red-600 border-red-600 hover:bg-red-50 order-last sm:order-first"
            >
              {isDeleting ? t.deleting : t.delete}
            </Button>
          ) : (
            <div className="hidden sm:block" />
          )}
          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1 sm:flex-none">
              {t.cancel}
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-1 sm:flex-none">
              {isLoading ? t.saving : t.save}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
