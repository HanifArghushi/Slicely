"use client";

import { useState, useCallback } from "react";
import { Loading } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";
import { toast } from "@/store/toastStore";
import StatCards from "../StatCards";
import OrderFilters from "../OrderFilters";
import type { OrderWithItems } from "../OrderCard";
import OrderDetailModal from "../OrderDetailModal";

const translations = {
  fi: {
    title: "Hallintapaneeli",
    ordersTitle: "Kaikki tilaukset",
    orderNumber: "Tilausnumero",
    customer: "Asiakas",
    total: "Summa",
    status: "Tila",
    date: "Päivämäärä",
    noOrders: "Ei tilauksia valituilla suodattimilla",
    updateFailed: "Tilauksen päivitys epäonnistui",
    preOrder: "Ennakkotilaus",
    statuses: {
      PENDING: "Odottaa",
      ACCEPTED: "Hyväksytty",
      READY: "Valmis",
      COMPLETED: "Noudettu",
      REJECTED: "Hylätty",
    },
  },
  en: {
    title: "Dashboard",
    ordersTitle: "All Orders",
    orderNumber: "Order #",
    customer: "Customer",
    total: "Total",
    status: "Status",
    date: "Date",
    noOrders: "No orders matching selected filters",
    updateFailed: "Failed to update the order",
    preOrder: "Pre-order",
    statuses: {
      PENDING: "Pending",
      ACCEPTED: "Accepted",
      READY: "Ready",
      COMPLETED: "Completed",
      REJECTED: "Rejected",
    },
  },
};

interface Filters {
  status: string;
  dateFrom: string;
  dateTo: string;
  preOrderOnly: boolean;
  search: string;
}

export default function KitchenDashboardPage() {
  const { language } = useLanguageStore();
  const t = translations[language];

  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);
  const [filters, setFilters] = useState<Filters>({
    status: "",
    dateFrom: "",
    dateTo: "",
    preOrderOnly: false,
    search: "",
  });

  // only fetch when the user clicks the search button
  const fetchOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (filters.status) params.append("status", filters.status);
      if (filters.dateFrom) params.append("dateFrom", filters.dateFrom);
      if (filters.dateTo) params.append("dateTo", filters.dateTo);
      if (filters.preOrderOnly) params.append("preOrderOnly", "true");
      if (filters.search) params.append("search", filters.search);

      const res = await fetch(`/api/orders?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch orders");

      const data = await res.json();
      setOrders(data);
      setHasFetched(true);
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("Failed to load orders");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  // same as the kitchen board: send the chosen action, explain a refusal, then show fresh data
  const handleStatusChange = async (
    orderId: string,
    status: string,
    prepTime?: number,
    rejectionReason?: string,
  ) => {
    try {
      const body: Record<string, unknown> = { status };
      if (prepTime) body.prepTime = prepTime;
      if (rejectionReason) body.rejectionReason = rejectionReason;

      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const message = language === "fi" ? data?.errorFi ?? data?.error : data?.error;
        toast.error(typeof message === "string" ? message : t.updateFailed);
      }
    } catch (error) {
      console.error("Failed to update order:", error);
      toast.error(t.updateFailed);
    }

    setSelectedOrder(null);
    fetchOrders();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "ACCEPTED":
        return "bg-blue-100 text-blue-800";
      case "READY":
        return "bg-green-100 text-green-800";
      case "COMPLETED":
        return "bg-gray-100 text-gray-800";
      case "REJECTED":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleString(language === "fi" ? "fi-FI" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">{t.title}</h2>
      <StatCards />

      {/*orders section*/}
      <div className="mt-8">
        <h3 className="text-xl font-bold mb-4">{t.ordersTitle}</h3>
        <OrderFilters filters={filters} onChange={setFilters} onSearch={fetchOrders} />

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loading />
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg">{error}</div>
        ) : !hasFetched ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
            {language === "fi"
              ? "Valitse suodattimet ja paina Hae"
              : "Select filters and press Search"}
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
            {t.noOrders}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    {t.orderNumber}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    {t.customer}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    {t.total}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    {t.status}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    {t.date}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">#{order.orderNumber}</span>
                        {order.preOrderDateTime && (
                          <span className="px-2 py-0.5 text-xs bg-purple-100 text-purple-800 rounded-full">
                            {t.preOrder}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                      {order.customerName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      €{Number(order.total).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(order.status)}`}>
                        {t.statuses[order.status as keyof typeof t.statuses]}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
