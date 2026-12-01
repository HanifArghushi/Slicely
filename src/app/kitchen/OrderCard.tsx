"use client";

import { Order } from "@prisma/client";
import { useLanguageStore } from "@/store/languageStore";
import { useCountdown } from "@/hooks/useCountdown";

const translations = {
  fi: {
    preOrder: "Ennakkotilaus",
    pickup: "Nouto",
    more: "muuta...",
    discount: "Alennus",
  },
  en: {
    preOrder: "Pre-order",
    pickup: "Pickup",
    more: "more...",
    discount: "Discount",
  },
};

// Type for items stored in JSON (matches CartItem structure from cartStore)
export interface OrderItemJson {
  cartItemId: string;
  itemId: string;
  name: { fi: string; en: string };
  quantity: number;
  size?: { id: string; name: { fi: string; en: string } };
  quantityOption?: { quantity: number; price: number };
  sizeSelection?: { id: string; name: { fi: string; en: string }; price: number };
  glutenFree?: boolean;
  extraMeat?: boolean;
  selectedToppings?: string[];
  extraToppings?: string[];
  spices?: string[];
  isMeal?: boolean;
  mealDrink?: string;
  mealPriceAddition?: number;
  side?: { id: string; name: { fi: string; en: string }; price: number };
  specialInstructions?: string;
  basePrice: number;
  unitPrice: number;
  totalPrice: number;
}

export type OrderWithItems = Omit<Order, 'items'> & {
  items: OrderItemJson[];
};

interface OrderCardProps {
  order: OrderWithItems;
  onViewDetails: (order: OrderWithItems) => void;
}

export default function OrderCard({ order, onViewDetails }: OrderCardProps) {
  const { language } = useLanguageStore();
  const t = translations[language];
  const isPreOrder = order.isPreOrder && order.preOrderDateTime;
  const hasDiscount = order.discountAmount && Number(order.discountAmount) > 0;
  
  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString("fi-FI", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("fi-FI", {
      day: "numeric",
      month: "numeric",
    });
  };

  const totalPrice = Number(order.total);
  const countdown = useCountdown(order.acceptedAt, order.prepTime, order.status);

  return (
    <div
      className={`rounded-lg shadow p-4 cursor-pointer hover:shadow-md transition-shadow ${
        countdown.isOverdue ? "bg-red-50 border-2 border-red-400" : "bg-white"
      }`}
      onClick={() => onViewDetails(order)}
    >
      <div className="flex justify-between items-start mb-2">
        <div>
          <span className="font-bold text-lg">#{order.orderNumber}</span>
          {isPreOrder && (
            <span className="ml-2 bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
              {t.preOrder}
            </span>
          )}
          {hasDiscount && (
            <span className="ml-2 bg-green-100 text-green-800 text-xs px-2 py-1 rounded">
              -{order.discountPercent}%
            </span>
          )}
        </div>
        <span className="text-sm text-gray-500">
          {formatTime(order.createdAt)}
        </span>
      </div>

      {isPreOrder && order.preOrderDateTime && (
        <div className="text-sm text-blue-600 font-medium mb-2">
          {t.pickup}: {formatDate(order.preOrderDateTime)} {language === 'fi' ? 'klo' : 'at'} {formatTime(order.preOrderDateTime)}
        </div>
      )}

      <div className="text-sm text-gray-600 mb-2">
        <div>{order.customerName}</div>
        <div>{order.customerPhone}</div>
      </div>

      <div className="text-sm mb-2">
        {order.items.slice(0, 3).map((item) => {
          const allToppings = [
            ...(item.selectedToppings || []),
            ...(item.extraToppings || [])
          ];
          const hasDetails = item.size || item.sizeSelection || allToppings.length > 0 || item.glutenFree || item.extraMeat || (item.spices && item.spices.length > 0) || item.specialInstructions;
          
          return (
            <div key={item.cartItemId} className="mb-1">
              <div className="truncate">
                {item.quantity}x {language === 'fi' ? item.name.fi : item.name.en}
                {item.size && <span className="text-gray-500"> ({language === 'fi' ? item.size.name.fi : item.size.name.en})</span>}
              </div>
              {hasDetails && (
                <div className="text-xs text-gray-500 ml-3">
                  {item.glutenFree && <span className="mr-2">{language === 'fi' ? 'Gluteeniton' : 'GF'}</span>}
                  {item.extraMeat && <span className="mr-2">{language === 'fi' ? 'Tuplaliha' : 'Extra meat'}</span>}
                  {allToppings.length > 0 && (
                    <span className="truncate block">{allToppings.slice(0, 3).join(", ")}{allToppings.length > 3 ? "..." : ""}</span>
                  )}
                  {item.spices && item.spices.length > 0 && (
                    <span className="truncate block">{item.spices.join(", ")}</span>
                  )}
                  {item.specialInstructions && (
                    <span className="block text-red-600 italic truncate">&quot;{item.specialInstructions}&quot;</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {order.items.length > 3 && (
          <div className="text-gray-500">+{order.items.length - 3} {t.more}</div>
        )}
      </div>

      {countdown.isActive && (
        <div className={`flex items-center gap-2 mb-2 px-2 py-1.5 rounded text-sm font-mono font-bold ${
          countdown.isOverdue
            ? "bg-red-100 text-red-700 animate-pulse"
            : "bg-blue-50 text-blue-700"
        }`}>
          {/* one text node that changes in place, and the "overdue" label is always
              mounted (only hidden), so the every-second update never inserts or removes nodes */}
          <span>
            {`${countdown.isOverdue ? "-" : ""}${String(countdown.minutes).padStart(2, "0")}:${String(countdown.seconds).padStart(2, "0")}`}
          </span>
          <span
            className={`text-xs font-sans font-medium ${countdown.isOverdue ? "" : "hidden"}`}
            aria-hidden={!countdown.isOverdue}
          >
            {language === "fi" ? "Myöhässä!" : "Overdue!"}
          </span>
        </div>
      )}

      <div className="font-bold text-right">
        {totalPrice.toFixed(2)} €
      </div>
    </div>
  );
}

