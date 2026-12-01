"use client";

import { useState, useEffect, useCallback } from "react";
import { useLanguageStore } from "@/store/languageStore";
import { Button, Loading } from "@/components/ui";

interface Category {
  id: string;
  categoryId: string;
  nameFi: string;
  nameEn: string;
}

interface Discount {
  id: string;
  nameFi: string;
  nameEn: string;
  percentage: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  categoryIds: string[];
  createdAt: string;
}

const translations = {
  fi: {
    title: "Alennukset",
    addNew: "Lisää uusi alennus",
    nameFi: "Nimi (suomi)",
    nameEn: "Nimi (englanti)",
    percentage: "Alennusprosentti (%)",
    startDate: "Alkamispäivä",
    endDate: "Päättymispäivä",
    isActive: "Aktiivinen",
    save: "Tallenna",
    cancel: "Peruuta",
    edit: "Muokkaa",
    delete: "Poista",
    noDiscounts: "Ei alennuksia",
    confirmDelete: "Haluatko varmasti poistaa tämän alennuksen?",
    active: "Aktiivinen",
    inactive: "Ei aktiivinen",
    expired: "Päättynyt",
    upcoming: "Tuleva",
    current: "Käynnissä",
    categories: "Kategoriat",
    allCategories: "Kaikki kategoriat",
    selectCategories: "Valitse kategoriat joihin alennus pätee",
  },
  en: {
    title: "Discounts",
    addNew: "Add new discount",
    nameFi: "Name (Finnish)",
    nameEn: "Name (English)",
    percentage: "Discount percentage (%)",
    startDate: "Start date",
    endDate: "End date",
    isActive: "Active",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    noDiscounts: "No discounts",
    confirmDelete: "Are you sure you want to delete this discount?",
    active: "Active",
    inactive: "Inactive",
    expired: "Expired",
    upcoming: "Upcoming",
    current: "Current",
    categories: "Categories",
    allCategories: "All categories",
    selectCategories: "Select categories this discount applies to",
  },
};

export default function DiscountsPage() {
  const { language } = useLanguageStore();
  const t = translations[language];

  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<Discount | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    nameFi: "",
    nameEn: "",
    percentage: "",
    startDate: "",
    endDate: "",
    isActive: true,
    categoryIds: [] as string[],
  });

  const fetchDiscounts = useCallback(async () => {
    try {
      const res = await fetch("/api/discounts");
      if (res.ok) {
        const data = await res.json();
        setDiscounts(data);
      }
    } catch (error) {
      console.error("Error fetching discounts:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/categories");
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  }, []);

  useEffect(() => {
    fetchDiscounts();
    fetchCategories();
  }, [fetchDiscounts, fetchCategories]);

  const resetForm = () => {
    setFormData({
      nameFi: "",
      nameEn: "",
      percentage: "",
      startDate: "",
      endDate: "",
      isActive: true,
      categoryIds: [],
    });
    setEditingDiscount(null);
    setShowForm(false);
  };

  const handleEdit = (discount: Discount) => {
    setEditingDiscount(discount);
    setFormData({
      nameFi: discount.nameFi,
      nameEn: discount.nameEn,
      percentage: discount.percentage.toString(),
      startDate: new Date(discount.startDate).toISOString().split("T")[0],
      endDate: new Date(discount.endDate).toISOString().split("T")[0],
      isActive: discount.isActive,
      categoryIds: discount.categoryIds || [],
    });
    setShowForm(true);
  };

  const handleCategoryToggle = (categoryId: string) => {
    setFormData((prev) => ({
      ...prev,
      categoryIds: prev.categoryIds.includes(categoryId)
        ? prev.categoryIds.filter((id) => id !== categoryId)
        : [...prev.categoryIds, categoryId],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const url = editingDiscount
        ? `/api/discounts/${editingDiscount.id}`
        : "/api/discounts";
      const method = editingDiscount ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        fetchDiscounts();
        resetForm();
      }
    } catch (error) {
      console.error("Error saving discount:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t.confirmDelete)) return;

    try {
      const res = await fetch(`/api/discounts/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchDiscounts();
      }
    } catch (error) {
      console.error("Error deleting discount:", error);
    }
  };

  const getDiscountStatus = (discount: Discount) => {
    const now = new Date();
    const start = new Date(discount.startDate);
    const end = new Date(discount.endDate);

    if (!discount.isActive) return { label: t.inactive, color: "bg-gray-100 text-gray-600" };
    if (now < start) return { label: t.upcoming, color: "bg-blue-100 text-blue-600" };
    if (now > end) return { label: t.expired, color: "bg-red-100 text-red-600" };
    return { label: t.current, color: "bg-green-100 text-green-600" };
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loading />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{t.title}</h1>
        {!showForm && (
          <Button onClick={() => setShowForm(true)} className="w-full sm:w-auto">{t.addNew}</Button>
        )}
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.nameFi}
                </label>
                <input
                  type="text"
                  value={formData.nameFi}
                  onChange={(e) => setFormData({ ...formData, nameFi: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.nameEn}
                </label>
                <input
                  type="text"
                  value={formData.nameEn}
                  onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.percentage}
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.percentage}
                  onChange={(e) => setFormData({ ...formData, percentage: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.startDate}
                </label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.endDate}
                </label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t.selectCategories}
              </label>
              <div className="border border-gray-300 rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                {categories.map((category) => (
                  <label
                    key={category.categoryId}
                    className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded"
                  >
                    <input
                      type="checkbox"
                      checked={formData.categoryIds.includes(category.categoryId)}
                      onChange={() => handleCategoryToggle(category.categoryId)}
                      className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                    />
                    <span className="text-sm text-gray-700">
                      {language === "fi" ? category.nameFi : category.nameEn}
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {formData.categoryIds.length === 0 ? t.allCategories : `${formData.categoryIds.length} ${t.categories.toLowerCase()}`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
              />
              <label htmlFor="isActive" className="text-sm font-medium text-gray-700">
                {t.isActive}
              </label>
            </div>

            <div className="flex gap-3">
              <Button type="submit" disabled={saving}>
                {saving ? "..." : t.save}
              </Button>
              <Button type="button" variant="secondary" onClick={resetForm}>
                {t.cancel}
              </Button>
            </div>
          </form>
        </div>
      )}

      {discounts.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
          {t.noDiscounts}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  {language === "fi" ? t.nameFi : t.nameEn}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  {t.percentage}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  {t.categories}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  {t.startDate}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  {t.endDate}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {discounts.map((discount) => {
                const status = getDiscountStatus(discount);
                const discountCategories = discount.categoryIds?.length > 0
                  ? categories.filter(c => discount.categoryIds.includes(c.categoryId))
                  : null;
                return (
                  <tr key={discount.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {language === "fi" ? discount.nameFi : discount.nameEn}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {discount.percentage}%
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {discountCategories
                        ? discountCategories.map(c => language === "fi" ? c.nameFi : c.nameEn).join(", ")
                        : t.allCategories}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {new Date(discount.startDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {new Date(discount.endDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${status.color}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => handleEdit(discount)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        {t.edit}
                      </button>
                      <button
                        onClick={() => handleDelete(discount.id)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        {t.delete}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
