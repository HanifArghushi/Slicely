"use client";

import { useState } from "react";
import { Button, Modal } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";
import { OrderWithItems } from "./OrderCard";
import PrepTimeModal from "./PrepTimeModal";

const translations = {
  fi: {
    orderTitle: "Tilaus",
    preOrder: "Ennakkotilaus",
    pickup: "Nouto",
    customer: "Asiakas",
    products: "Tuotteet",
    size: "Koko",
    toppings: "Täytteet",
    spice: "Mausteet",
    orderNotes: "Lisätiedot tilaukseen",
    subtotal: "Välisumma",
    discount: "Alennus",
    total: "Yhteensä",
    accept: "Hyväksy",
    confirmPreOrder: "Vahvista ennakkotilaus",
    reject: "Hylkää",
    confirmReject: "Vahvista hylkäys",
    cancel: "Peruuta tilaus",
    confirmCancel: "Vahvista peruutus",
    back: "Takaisin",
    reasonLabel: "Syy (valinnainen)",
    reasonPlaceholderReject: "Esim. liian kiireinen, raaka-aineet loppu...",
    reasonPlaceholderCancel: "Esim. asiakkaan pyyntö, väärä tilaus...",
    startPreparing: "Aloita valmistus",
    markReady: "Merkitse valmiiksi",
    markPickedUp: "Merkitse noudetuksi",
    adjustTime: "Muuta aikaa",
  },
  en: {
    orderTitle: "Order",
    preOrder: "Pre-order",
    pickup: "Pickup",
    customer: "Customer",
    products: "Products",
    size: "Size",
    toppings: "Toppings",
    spice: "Spice",
    orderNotes: "Order notes",
    subtotal: "Subtotal",
    discount: "Discount",
    total: "Total",
    accept: "Accept",
    confirmPreOrder: "Confirm pre-order",
    reject: "Reject",
    confirmReject: "Confirm rejection",
    cancel: "Cancel order",
    confirmCancel: "Confirm cancellation",
    back: "Back",
    reasonLabel: "Reason (optional)",
    reasonPlaceholderReject: "e.g. too busy, ingredients out of stock...",
    reasonPlaceholderCancel: "e.g. customer request, wrong order...",
    startPreparing: "Start preparing",
    markReady: "Mark as ready",
    markPickedUp: "Mark as picked up",
    adjustTime: "Adjust time",
  },
};

interface OrderDetailModalProps {
  order: OrderWithItems | null;
  onClose: () => void;
  onStatusChange: (orderId: string, status: string, prepTime?: number, rejectionReason?: string) => void;
}

// internal view state — which set of action buttons is currently shown
type ActionView = "default" | "rejecting" | "cancelling";

export default function OrderDetailModal({
  order,
  onClose,
  onStatusChange,
}: OrderDetailModalProps) {
  const [showPrepTime, setShowPrepTime] = useState(false);
  const [showAdjustTime, setShowAdjustTime] = useState(false);
  const [actionView, setActionView] = useState<ActionView>("default");
  const [reason, setReason] = useState("");
  const { language } = useLanguageStore();
  const t = translations[language];

  if (!order) return null;

  const isPreOrder = order.isPreOrder && order.preOrderDateTime;

  const formatDateTime = (date: Date) => {
    return new Date(date).toLocaleString(language === 'fi' ? "fi-FI" : "en-US", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleAccept = (minutes: number) => {
    onStatusChange(order.id, "ACCEPTED", minutes);
    setShowPrepTime(false);
  };

  // for pre orders, accept without prep time because customer already specified pickup time
  const handleAcceptPreOrder = () => {
    onStatusChange(order.id, "SCHEDULED");
  };

  // adjusting prep time on an ACCEPTED order: reuse PrepTimeModal, send only prepTime (no status)
  const handleAdjustTime = (minutes: number) => {
    onStatusChange(order.id, "ACCEPTED", minutes);
    setShowAdjustTime(false);
  };

  // single confirm path for both reject and cancel — they only differ in the status sent
  const handleConfirmStopAction = () => {
    const status = actionView === "rejecting" ? "REJECTED" : "CANCELLED";
    onStatusChange(order.id, status, undefined, reason.trim() || undefined);
    setActionView("default");
    setReason("");
  };

  const handleCancelStopAction = () => {
    setActionView("default");
    setReason("");
  };

  const totalPrice = Number(order.total);
  const subtotalPrice = Number(order.subtotal);
  const discountAmount = order.discountAmount ? Number(order.discountAmount) : 0;
  const hasDiscount = discountAmount > 0;

  // kitchen staff can cancel from any non-terminal state (REJECTED/COMPLETED/CANCELLED are terminal)
  const canCancel = ["PENDING", "SCHEDULED", "ACCEPTED", "READY"].includes(order.status);

  return (
    <>
      <Modal isOpen={true} onClose={onClose} title={`${t.orderTitle} #${order.orderNumber}`} size="lg">
        <p className="text-sm text-gray-500 -mt-4 mb-4">
          {formatDateTime(order.createdAt)}
        </p>

        {isPreOrder && order.preOrderDateTime && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
            <span className="font-medium text-blue-800">{t.preOrder}</span>
            <p className="text-blue-600">
              {t.pickup}: {formatDateTime(order.preOrderDateTime)}
            </p>
          </div>
        )}

        <div className="border-b pb-4 mb-4">
          <h3 className="font-medium mb-2">{t.customer}</h3>
          <p>{order.customerName}</p>
          <p>{order.customerPhone}</p>
          {order.customerEmail && <p>{order.customerEmail}</p>}
        </div>

        <div className="border-b pb-4 mb-4">
          <h3 className="font-medium mb-2">{t.products}</h3>
          {order.items.map((item) => {
            // combine all toppings
            const allToppings = [
              ...(item.selectedToppings || []),
              ...(item.extraToppings || [])
            ];

            return (
              <div key={item.cartItemId} className="mb-3 pb-3 border-b last:border-b-0">
                <div className="flex justify-between">
                  <span className="font-medium">
                    {item.quantity}x {language === 'fi' ? item.name.fi : item.name.en}
                  </span>
                  <span>{item.totalPrice.toFixed(2)} €</span>
                </div>
                {/* item options */}
                <div className="text-sm text-gray-600 mt-1 space-y-0.5">
                  {item.size && (
                    <p>{t.size}: {language === 'fi' ? item.size.name.fi : item.size.name.en}</p>
                  )}
                  {item.sizeSelection && (
                    <p>{t.size}: {language === 'fi' ? item.sizeSelection.name.fi : item.sizeSelection.name.en}</p>
                  )}
                  {item.quantityOption && (
                    <p>{item.quantityOption.quantity} {language === 'fi' ? 'kpl' : 'pcs'}</p>
                  )}
                  {item.glutenFree && (
                    <p>{language === 'fi' ? 'Gluteeniton' : 'Gluten-free'}</p>
                  )}
                  {item.extraMeat && (
                    <p>{language === 'fi' ? 'Tuplaliha' : 'Extra meat'}</p>
                  )}
                  {item.spices && item.spices.length > 0 && (
                    <p>{t.spice}: {item.spices.join(', ')}</p>
                  )}
                  {allToppings.length > 0 && (
                    <p>{t.toppings}: {allToppings.join(', ')}</p>
                  )}
                  {item.isMeal && item.mealDrink && (
                    <p>{language === 'fi' ? 'Ateriajuoma' : 'Meal drink'}: {item.mealDrink}</p>
                  )}
                  {item.side && (
                    <p>{language === 'fi' ? 'Lisuke' : 'Side'}: {language === 'fi' ? item.side.name.fi : item.side.name.en}</p>
                  )}
                </div>
                {item.specialInstructions && (
                  <p className="text-sm text-red-600 mt-1 italic">
                    &quot;{item.specialInstructions}&quot;
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {order.specialInstructions && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
            <h3 className="font-medium text-yellow-800 mb-1">{t.orderNotes}</h3>
            <p className="text-yellow-700">{order.specialInstructions}</p>
          </div>
        )}

        <div className="text-right mb-6 space-y-1">
          {hasDiscount && (
            <>
              <div className="text-sm text-gray-600">
                {t.subtotal}: {subtotalPrice.toFixed(2)} €
              </div>
              <div className="text-sm text-green-600">
                {t.discount} ({order.discountName} -{order.discountPercent}%): -{discountAmount.toFixed(2)} €
              </div>
            </>
          )}
          <div className="text-xl font-bold">
            {t.total}: {totalPrice.toFixed(2)} €
          </div>
        </div>

        {/* Action area: either the default state-specific buttons OR an inline reason form */}
        {actionView === "default" ? (
          <div className="flex flex-wrap gap-2 pb-4">
            {order.status === "PENDING" && (
              <>
                {isPreOrder ? (
                  <Button onClick={handleAcceptPreOrder} className="flex-1 min-w-[140px]">
                    {t.confirmPreOrder}
                  </Button>
                ) : (
                  <Button onClick={() => setShowPrepTime(true)} className="flex-1 min-w-[140px]">
                    {t.accept}
                  </Button>
                )}
                <Button variant="outline" onClick={() => setActionView("rejecting")} className="flex-1 min-w-[140px]">
                  {t.reject}
                </Button>
              </>
            )}

            {order.status === "SCHEDULED" && (
              <Button onClick={() => setShowPrepTime(true)} className="flex-1 min-w-[140px]">
                {t.startPreparing}
              </Button>
            )}

            {order.status === "ACCEPTED" && (
              <>
                <Button onClick={() => onStatusChange(order.id, "READY")} className="flex-1 min-w-[140px]">
                  {t.markReady}
                </Button>
                <Button variant="outline" onClick={() => setShowAdjustTime(true)} className="flex-1 min-w-[140px]">
                  {t.adjustTime}
                </Button>
              </>
            )}

            {order.status === "READY" && (
              <Button
                variant="secondary"
                onClick={() => onStatusChange(order.id, "COMPLETED")}
                className="flex-1 min-w-[140px]"
              >
                {t.markPickedUp}
              </Button>
            )}

            {/* Cancel is available on any non-terminal state. Hidden on PENDING because Reject covers it. */}
            {canCancel && order.status !== "PENDING" && (
              <Button variant="outline" onClick={() => setActionView("cancelling")} className="flex-1 min-w-[140px]">
                {t.cancel}
              </Button>
            )}
          </div>
        ) : (
          <div className="pb-4 space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {t.reasonLabel}
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={actionView === "rejecting" ? t.reasonPlaceholderReject : t.reasonPlaceholderCancel}
              rows={3}
              maxLength={500}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
              autoFocus
            />
            <div className="flex gap-2">
              <Button variant="secondary" onClick={handleCancelStopAction} className="flex-1">
                {t.back}
              </Button>
              <Button onClick={handleConfirmStopAction} className="flex-1">
                {actionView === "rejecting" ? t.confirmReject : t.confirmCancel}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <PrepTimeModal
        isOpen={showPrepTime}
        onClose={() => setShowPrepTime(false)}
        onSelect={handleAccept}
      />

      <PrepTimeModal
        isOpen={showAdjustTime}
        onClose={() => setShowAdjustTime(false)}
        onSelect={handleAdjustTime}
      />
    </>
  );
}
