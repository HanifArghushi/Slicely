"use client";

import { useState } from "react";
import { Button, Modal } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";

const translations = {
  fi: {
    addTitle: "Lisää kategoria",
    editTitle: "Muokkaa kategoriaa",
    nameFi: "Nimi (suomi)",
    nameEn: "Nimi (englanti)",
    sortOrder: "Järjestys",
    cancel: "Peruuta",
    save: "Tallenna",
    saving: "Tallennetaan...",
    error: "Tallennus epäonnistui",
    delete: "Poista",
    deleting: "Poistetaan...",
    deleteConfirm: "Haluatko varmasti poistaa tämän kategorian? Kaikki sen tuotteet poistetaan myös.",
  },
  en: {
    addTitle: "Add Category",
    editTitle: "Edit Category",
    nameFi: "Name (Finnish)",
    nameEn: "Name (English)",
    sortOrder: "Sort Order",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving...",
    error: "Failed to save",
    delete: "Delete",
    deleting: "Deleting...",
    deleteConfirm: "Are you sure you want to delete this category? All its items will also be deleted.",
  },
};

//category interface matching Prisma schema (id is cuid string, not number)
interface Category {
  id: string;
  nameFi: string;
  nameEn: string;
  sortOrder: number;
}

interface CategoryFormProps {
  category: Category | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CategoryForm({
  category,
  onClose,
  onSuccess,
}: CategoryFormProps) {
  const [nameFi, setNameFi] = useState(category?.nameFi || "");
  const [nameEn, setNameEn] = useState(category?.nameEn || "");
  const [sortOrder, setSortOrder] = useState(category?.sortOrder || 0);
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
      const url = category
        ? `/api/categories/${category.id}`
        : "/api/categories";
      const method = category ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nameFi, nameEn, sortOrder }),
      });

      if (!response.ok) throw new Error("Failed to save");
      onSuccess();
    } catch {
      setError(t.error);
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!category) return;
    if (!confirm(t.deleteConfirm)) return;
    
    setIsDeleting(true);
    setError("");

    try {
      const response = await fetch(`/api/categories/${category.id}`, {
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
      title={category ? t.editTitle : t.addTitle}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">
            {error}
          </div>
        )}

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

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t.sortOrder}
          </label>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(parseInt(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>

        <div className="flex flex-col sm:flex-row justify-between gap-3 pt-4 pb-4">
          {category ? (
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
