"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Loading } from "@/components/ui";
import { useLanguageStore } from "@/store/languageStore";
import { toast } from "@/store/toastStore";
import OrderCard, { OrderWithItems } from "./OrderCard";
import OrderDetailModal from "./OrderDetailModal";

const translations = {
  fi: {
    pending: "Odottaa",
    scheduled: "Ajastetut ennakkotilaukset",
    inProgress: "Työn alla",
    ready: "Valmiit",
    noPending: "Ei odottavia tilauksia",
    noScheduled: "Ei ajastettuja tilauksia",
    noInProgress: "Ei tilauksia työn alla",
    noReady: "Ei valmiita tilauksia",
    pickupAt: "Nouto",
    startNow: "Aloita nyt!",
    overdue: "Myöhässä!",
    updateFailed: "Tilauksen päivitys epäonnistui",
  },
  en: {
    pending: "Pending",
    scheduled: "Scheduled Pre-orders",
    inProgress: "In Progress",
    ready: "Ready",
    noPending: "No pending orders",
    noScheduled: "No scheduled orders",
    noInProgress: "No orders in progress",
    noReady: "No ready orders",
    pickupAt: "Pickup",
    startNow: "Start now!",
    overdue: "Overdue!",
    updateFailed: "Failed to update the order",
  },
};

// urgency window: alert the kitchen when a scheduled pickup is within this many minutes.
// 30 min gives time to prep the order before the customer arrives.
const SCHEDULED_IMMINENT_MINUTES = 30;

// statuses shown on the board (used for both the version check and the full list)
const ACTIVE_STATUSES = "PENDING,SCHEDULED,ACCEPTED,READY";

type ScheduledUrgency = "normal" | "imminent" | "overdue";

function getScheduledUrgency(preOrderDateTime: Date | string | null): ScheduledUrgency {
  if (!preOrderDateTime) return "normal";
  const minutesUntilPickup = (new Date(preOrderDateTime).getTime() - Date.now()) / 60000;
  if (minutesUntilPickup < 0) return "overdue";
  if (minutesUntilPickup <= SCHEDULED_IMMINENT_MINUTES) return "imminent";
  return "normal";
}

export default function OrderDashboard() {
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastOrderCountRef = useRef<number | null>(null); // null = initial load
  const lastVersionRef = useRef<string | null>(null); // last seen /api/orders/version value
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const { language } = useLanguageStore();
  const t = translations[language];

  // screen Wake Lock, prevents tablet screen from turning off
  useEffect(() => {
    const requestWakeLock = async () => {
      try {
        if ("wakeLock" in navigator) {
          wakeLockRef.current = await navigator.wakeLock.request("screen");
          console.log("Screen wake lock activated");
        }
      } catch (err) {
        console.log("Wake lock request failed:", err);
      }
    };

    requestWakeLock();

    // reacquire wake lock when page becomes visible again
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        requestWakeLock();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (wakeLockRef.current) {
        wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    };
  }, []);

  // enable sound on first user interaction
  const enableSound = useCallback(() => {
    if (!soundEnabled && audioRef.current) {
      // play and immediately pause to unlock audio
      audioRef.current.play().then(() => {
        audioRef.current?.pause();
        audioRef.current!.currentTime = 0;
        setSoundEnabled(true);
      }).catch(() => {
        // audio play failed, will try again on next interaction
      });
    }
  }, [soundEnabled]);

  // stop the alert sound
  const stopAlert = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  // fetchOrders(): a cheap "has anything changed?" check first, then the full list only if needed.
  // fetchOrders(true): always reload the full list (after the kitchen changes an order).
  const fetchOrders = useCallback(async (force = false) => {
    // skip polling when tab is not visible (saves database reads)
    if (!force && !loading && document.hidden) return

    try {
      // ~50-byte version check instead of downloading every active order (with items) every 10 s;
      // keeps database egress tiny while the board is open all day
      const versionRes = await fetch(`/api/orders/version?status=${ACTIVE_STATUSES}`, { cache: "no-store" });
      if (versionRes.ok) {
        const { version } = await versionRes.json();
        if (!force && version === lastVersionRef.current) return;
        lastVersionRef.current = version;
      }

      const res = await fetch(`/api/orders?status=${ACTIVE_STATUSES}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Failed to fetch orders (${res.status})`);
      const data = await res.json();

      // Check for new orders
      const pendingOrders = data.filter((o: OrderWithItems) => o.status === "PENDING");

      //play sound (loops) if: not initial load AND pending count increased
      if (lastOrderCountRef.current !== null && pendingOrders.length > lastOrderCountRef.current) {
        audioRef.current?.play().catch(() => {
          // audio play failed (browser restriction)
        });
      }
      lastOrderCountRef.current = pendingOrders.length;

      setOrders(data);
    } catch (error) {
      console.error("Failed to fetch orders:", error);
    } finally {
      setLoading(false);
    }
  }, [loading]);

  useEffect(() => {
    fetchOrders();

    // the demo restaurant is open 24/7, so poll at the same interval all day
    // (fetchOrders already skips requests while the tab is hidden)
    const POLL_INTERVAL = 10000; // 10 seconds
    const interval = setInterval(() => fetchOrders(), POLL_INTERVAL);

    // also check when tab becomes visible again
    const handleVisibility = () => {
      if (!document.hidden) fetchOrders();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchOrders]);

  // fetch full order (with items) when opening detail modal
  const handleViewDetails = async (order: OrderWithItems) => {
    try {
      const res = await fetch(`/api/orders/${order.id}`);
      if (!res.ok) throw new Error("Failed to fetch order details");
      const fullOrder = await res.json();
      setSelectedOrder(fullOrder);
    } catch (error) {
      console.error("Failed to fetch order details:", error);
    }
  };

  const handleStatusChange = async (
    orderId: string,
    status: string,
    prepTime?: number,
    rejectionReason?: string,
  ) => {
    // stop notification sound when the kitchen takes action on an order
    stopAlert();

    try {
      // when adjusting prep time on an already-ACCEPTED order, the modal sends
      // status=ACCEPTED + prepTime; the API resets acceptedAt for a fresh countdown.
      const body: Record<string, unknown> = { status };
      if (prepTime) body.prepTime = prepTime;
      if (rejectionReason) body.rejectionReason = rejectionReason;

      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      // e.g. another tablet already moved this order on: say why, then show the current board
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const message = language === "fi" ? data?.errorFi ?? data?.error : data?.error;
        toast.error(typeof message === "string" ? message : t.updateFailed);
      }

      setSelectedOrder(null);
      fetchOrders(true);
    } catch (error) {
      console.error("Failed to update order:", error);
    }
  };

  const groupedOrders = {
    PENDING: orders.filter((o) => o.status === "PENDING"),
    // sort SCHEDULED by pickup time ascending so the most urgent appears first;
    // urgency highlighting (see SCHEDULED_IMMINENT_MINUTES) relies on this ordering.
    SCHEDULED: orders
      .filter((o) => o.status === "SCHEDULED")
      .sort((a, b) => {
        const at = a.preOrderDateTime ? new Date(a.preOrderDateTime).getTime() : 0;
        const bt = b.preOrderDateTime ? new Date(b.preOrderDateTime).getTime() : 0;
        return at - bt;
      }),
    ACCEPTED: orders.filter((o) => o.status === "ACCEPTED"),
    READY: orders.filter((o) => o.status === "READY"),
  };

  if (loading) {
    return <Loading size="lg" className="py-12" />;
  }

  return (
    <>
      {/* Hidden audio element for notification sound, loops until stopped */}
      <audio ref={audioRef} src="/notification.wav" preload="auto" loop />

      {/*sound status indicator */}
      <div className="mb-4 flex items-center gap-2">
        <button
          onClick={() => {
            if (!soundEnabled) {
              enableSound();
            }
          }}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            soundEnabled
              ? 'bg-green-100 text-green-700'
              : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
          }`}
        >
          {soundEnabled ? (
            <>
              <span>🔔</span>
              <span>{language === 'fi' ? 'Ääni päällä' : 'Sound enabled'}</span>
            </>
          ) : (
            <>
              <span>🔕</span>
              <span>{language === 'fi' ? 'Klikkaa aktivoidaksesi ääni' : 'Click to enable sound'}</span>
            </>
          )}
        </button>
      </div>

      {/*scheduled pre orders section, only show when there are scheduled orders */}
      {groupedOrders.SCHEDULED.length > 0 && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-lg p-4">
          <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-amber-700">
            <span className="w-3 h-3 bg-amber-500 rounded-full"></span>
            {t.scheduled} ({groupedOrders.SCHEDULED.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {groupedOrders.SCHEDULED.map((order) => {
              const urgency = getScheduledUrgency(order.preOrderDateTime);
              const cardClass = urgency === "overdue"
                ? "bg-red-50 border-2 border-red-400 animate-pulse"
                : urgency === "imminent"
                ? "bg-red-50 border-2 border-red-300"
                : "bg-white border border-amber-100";
              const timeClass = urgency === "normal" ? "text-amber-600" : "text-red-700";

              return (
                <div
                  key={order.id}
                  onClick={() => handleViewDetails(order)}
                  className={`rounded-lg p-3 cursor-pointer hover:shadow-md transition-shadow ${cardClass}`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold">#{order.orderNumber}</span>
                    <span className={`text-xs font-medium ${timeClass}`}>
                      {t.pickupAt}: {order.preOrderDateTime && new Date(order.preOrderDateTime).toLocaleString(language === 'fi' ? 'fi-FI' : 'en-GB', {
                        day: 'numeric',
                        month: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{order.customerName}</p>
                  {urgency !== "normal" && (
                    <p className="text-xs font-bold text-red-700 mt-1">
                      {urgency === "overdue" ? t.overdue : t.startNow}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Pending Orders */}
        <div>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
            {t.pending} ({groupedOrders.PENDING.length})
          </h3>
          <div className="space-y-4">
            {groupedOrders.PENDING.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onViewDetails={handleViewDetails}
              />
            ))}
            {groupedOrders.PENDING.length === 0 && (
              <p className="text-gray-500 text-center py-4">{t.noPending}</p>
            )}
          </div>
        </div>

        {/* in progress (accepted) orders */}
        <div>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
            {t.inProgress} ({groupedOrders.ACCEPTED.length})
          </h3>
          <div className="space-y-4">
            {groupedOrders.ACCEPTED.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onViewDetails={handleViewDetails}
              />
            ))}
            {groupedOrders.ACCEPTED.length === 0 && (
              <p className="text-gray-500 text-center py-4">{t.noInProgress}</p>
            )}
          </div>
        </div>

        {/* Ready Orders */}
        <div>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-green-500 rounded-full"></span>
            {t.ready} ({groupedOrders.READY.length})
          </h3>
          <div className="space-y-4">
            {groupedOrders.READY.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onViewDetails={handleViewDetails}
              />
            ))}
            {groupedOrders.READY.length === 0 && (
              <p className="text-gray-500 text-center py-4">{t.noReady}</p>
            )}
          </div>
        </div>
      </div>

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusChange={handleStatusChange}
      />
    </>
  );
}
