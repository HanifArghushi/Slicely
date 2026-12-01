"use client";

import { useLanguageStore } from "@/store/languageStore";

const translations = {
  fi: {
    search: "Hae tilauksista...",
    status: "Tila",
    all: "Kaikki",
    pending: "Odottaa",
    accepted: "Hyväksytty",
    ready: "Valmis",
    completed: "Noudettu",
    rejected: "Hylätty",
    dateFrom: "Alkaen",
    dateTo: "Asti",
    preOrderOnly: "Vain ennakkotilaukset",
    clear: "Tyhjenna",
    searchButton: "Hae",
    today: "Tanaan",
    yesterday: "Eilen",
  },
  en: {
    search: "Search orders...",
    status: "Status",
    all: "All",
    pending: "Pending",
    accepted: "Accepted",
    ready: "Ready",
    completed: "Completed",
    rejected: "Rejected",
    dateFrom: "From",
    dateTo: "To",
    preOrderOnly: "Pre-orders only",
    clear: "Clear",
    searchButton: "Search",
    today: "Today",
    yesterday: "Yesterday",
  },
};

interface Filters {
  status: string;
  dateFrom: string;
  dateTo: string;
  preOrderOnly: boolean;
  search: string;
}

interface OrderFiltersProps {
  filters: Filters;
  onChange: (filters: Filters) => void;
  onSearch: () => void;
}

export default function OrderFilters({ filters, onChange, onSearch }: OrderFiltersProps) {
  const { language } = useLanguageStore();
  const t = translations[language];

  const handleClear = () => {
    onChange({
      status: "",
      dateFrom: "",
      dateTo: "",
      preOrderOnly: false,
      search: "",
    });
  };

  const getDateString = (date: Date) => {
    return date.toISOString().split("T")[0];
  };

  const handleToday = () => {
    const today = getDateString(new Date());
    onChange({ ...filters, dateFrom: today, dateTo: today });
  };

  const handleYesterday = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateStr = getDateString(yesterday);
    onChange({ ...filters, dateFrom: dateStr, dateTo: dateStr });
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* search */}
        <div>
          <input
            type="text"
            placeholder={t.search}
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>

        {/* status*/}
        <div>
          <select
            value={filters.status}
            onChange={(e) => onChange({ ...filters, status: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            <option value="">{t.all}</option>
            <option value="PENDING">{t.pending}</option>
            <option value="ACCEPTED">{t.accepted}</option>
            <option value="READY">{t.ready}</option>
            <option value="COMPLETED">{t.completed}</option>
            <option value="REJECTED">{t.rejected}</option>
          </select>
        </div>

        {/* date from*/}
        <div>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => onChange({ ...filters, dateFrom: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>

        {/*date to */}
        <div>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => onChange({ ...filters, dateTo: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>

        {/* pre-order & clear */}
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.preOrderOnly}
              onChange={(e) => onChange({ ...filters, preOrderOnly: e.target.checked })}
              className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
            />
            <span className="text-sm text-gray-700">{t.preOrderOnly}</span>
          </label>
          <button
            onClick={handleClear}
            className="px-3 py-1 text-sm text-gray-600 hover:text-gray-900"
          >
            {t.clear}
          </button>
        </div>
      </div>

      {/* quick date buttons and search */}
      <div className="flex items-center gap-3 mt-4">
        <button
          onClick={handleToday}
          className="px-3 py-1.5 text-sm font-medium bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
        >
          {t.today}
        </button>
        <button
          onClick={handleYesterday}
          className="px-3 py-1.5 text-sm font-medium bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
        >
          {t.yesterday}
        </button>
        <button
          onClick={onSearch}
          className="ml-auto px-6 py-1.5 text-sm font-medium bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
        >
          {t.searchButton}
        </button>
      </div>
    </div>
  );
}
