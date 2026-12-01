"use client";

import { useEffect, useState, useCallback } from "react";
import { Button, Loading } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";
import CategoryForm from "./CategoryForm";

const translations = {
  fi: {
    title: "Ruokalistan hallinta",
    addCategory: "Lisää kategoria",
    items: "tuotetta",
    edit: "Muokkaa",
    error: "Kategorioiden lataus epäonnistui",
    noCategories: "Ei kategorioita",
    //backup
    backupTitle: "Menu-varmuuskopiot",
    backupDescription: "Luo varmuuskopioita menuista ja palauta ne tarvittaessa.",
    createBackup: "Luo varmuuskopio",
    creating: "Luodaan...",
    restore: "Palauta",
    restoring: "Palautetaan...",
    delete: "Poista",
    noBackups: "Ei varmuuskopioita",
    backupName: "Varmuuskopion nimi",
    created: "Luotu",
    categories: "Kategoriat",
    itemsLabel: "Tuotteet",
    restoreConfirm: "Haluatko varmasti palauttaa tämän varmuuskopion? Nykyinen menu korvataan.",
    deleteConfirm: "Haluatko varmasti poistaa tämän varmuuskopion?",
    operationError: "Toiminto epäonnistui",
    success: "Toiminto onnistui",
  },
  en: {
    title: "Menu Management",
    addCategory: "Add Category",
    items: "items",
    edit: "Edit",
    error: "Failed to load categories",
    noCategories: "No categories",
    //backup
    backupTitle: "Menu Backups",
    backupDescription: "Create backups of your menu and restore them when needed.",
    createBackup: "Create Backup",
    creating: "Creating...",
    restore: "Restore",
    restoring: "Restoring...",
    delete: "Delete",
    noBackups: "No backups available",
    backupName: "Backup Name",
    created: "Created",
    categories: "Categories",
    itemsLabel: "Items",
    restoreConfirm: "Are you sure you want to restore this backup? The current menu will be replaced.",
    deleteConfirm: "Are you sure you want to delete this backup?",
    operationError: "Operation failed",
    success: "Operation successful",
  },
};

// category interface matching Prisma schema (id is cuid string, not number)
interface Category {
  id: string;
  nameFi: string;
  nameEn: string;
  sortOrder: number;
  _count?: { items: number };
}

interface Backup {
  id: string;
  name: string;
  createdAt: string;
  categoryCount: number;
  itemCount: number;
}

export default function MenuPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const { language } = useLanguageStore();
  const t = translations[language];

  //backup state
  const [backups, setBackups] = useState<Backup[]>([]);
  const [backupsLoading, setBackupsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [backupName, setBackupName] = useState("");
  const [backupMessage, setBackupMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await fetch("/api/categories?includeCount=true");
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setCategories(data);
    } catch {
      setError(t.error);
    } finally {
      setIsLoading(false);
    }
  }, [t.error]);

  const fetchBackups = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/menu-backup");
      if (response.ok) {
        const data = await response.json();
        setBackups(data.backups || []);
      }
    } catch (error) {
      console.error("Failed to fetch backups:", error);
    } finally {
      setBackupsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
    fetchBackups();
  }, [fetchCategories, fetchBackups]);

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setShowForm(true);
  };

  const handleAdd = () => {
    setEditingCategory(null);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingCategory(null);
  };

  const handleFormSuccess = () => {
    handleFormClose();
    fetchCategories();
  };

  //backup handlers
  const handleCreateBackup = async () => {
    if (!backupName.trim()) return;
    
    setIsCreating(true);
    setBackupMessage(null);

    try {
      const response = await fetch("/api/admin/menu-backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: backupName.trim() }),
      });

      if (!response.ok) throw new Error("Failed to create backup");
      
      setBackupName("");
      await fetchBackups();
      setBackupMessage({ type: "success", text: t.success });
    } catch {
      setBackupMessage({ type: "error", text: t.operationError });
    } finally {
      setIsCreating(false);
    }
  };

  const handleRestore = async (backupId: string) => {
    if (!confirm(t.restoreConfirm)) return;
    
    setRestoringId(backupId);
    setBackupMessage(null);

    try {
      const response = await fetch("/api/admin/menu-backup", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backupId }),
      });

      if (!response.ok) throw new Error("Failed to restore backup");
      
      setBackupMessage({ type: "success", text: t.success });
      await fetchCategories(); // refresh categories after restore
    } catch {
      setBackupMessage({ type: "error", text: t.operationError });
    } finally {
      setRestoringId(null);
    }
  };

  const handleDelete = async (backupId: string) => {
    if (!confirm(t.deleteConfirm)) return;
    
    setBackupMessage(null);

    try {
      const response = await fetch(`/api/admin/menu-backup?id=${backupId}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete backup");
      
      await fetchBackups();
      setBackupMessage({ type: "success", text: t.success });
    } catch {
      setBackupMessage({ type: "error", text: t.operationError });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString(language === "fi" ? "fi-FI" : "en-US");
  };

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

  return (
    <div className="space-y-8 max-w-full">
      {/* categories section*/}
      <div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
          <h2 className="text-xl sm:text-2xl font-bold">{t.title}</h2>
          <Button onClick={handleAdd} className="w-full sm:w-auto">{t.addCategory}</Button>
        </div>

        {categories.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
            {t.noCategories}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md divide-y">
            {categories.map((category) => (
              <a
                key={category.id}
                href={`/admin/menu/${category.id}`}
                className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
              >
                <div>
                  <h3 className="font-medium text-gray-900">
                    {language === "fi" ? category.nameFi : category.nameEn}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {category._count?.items || 0} {t.items}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.preventDefault();
                    handleEdit(category);
                  }}
                >
                  {t.edit}
                </Button>
              </a>
            ))}
          </div>
        )}

        {showForm && (
          <CategoryForm
            category={editingCategory}
            onClose={handleFormClose}
            onSuccess={handleFormSuccess}
          />
        )}
      </div>

      {/* backup section*/}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">{t.backupTitle}</h2>
        <p className="text-gray-600 mb-6">{t.backupDescription}</p>

        {backupMessage && (
          <div
            className={`mb-4 p-3 rounded-md text-sm ${
              backupMessage.type === "success"
                ? "bg-green-50 text-green-600"
                : "bg-red-50 text-red-600"
            }`}
          >
            {backupMessage.text}
          </div>
        )}

        {/* Create Backup Form */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <input
            type="text"
            value={backupName}
            onChange={(e) => setBackupName(e.target.value)}
            placeholder={t.backupName}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <Button
            onClick={handleCreateBackup}
            disabled={isCreating || !backupName.trim()}
            className="w-full sm:w-auto"
          >
            {isCreating ? t.creating : t.createBackup}
          </Button>
        </div>

        {/* Backups List */}
        {backupsLoading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : backups.length === 0 ? (
          <div className="text-center py-8 text-gray-500">{t.noBackups}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    {t.backupName}
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    {t.created}
                  </th>
                  <th className="text-center py-3 px-4 font-medium text-gray-700">
                    {t.categories}
                  </th>
                  <th className="text-center py-3 px-4 font-medium text-gray-700">
                    {t.itemsLabel}
                  </th>
                  <th className="text-right py-3 px-4 font-medium text-gray-700">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {backups.map((backup) => (
                  <tr key={backup.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium">{backup.name}</td>
                    <td className="py-3 px-4 text-gray-600">
                      {formatDate(backup.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-center">{backup.categoryCount}</td>
                    <td className="py-3 px-4 text-center">{backup.itemCount}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleRestore(backup.id)}
                          disabled={restoringId === backup.id}
                        >
                          {restoringId === backup.id ? t.restoring : t.restore}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(backup.id)}
                          className="text-red-600 border-red-600 hover:bg-red-50"
                        >
                          {t.delete}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
