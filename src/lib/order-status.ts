import type { OrderStatus } from "@prisma/client"

// Which status an order may move to from which status.
// Mirrors the actions offered in src/app/kitchen/OrderDetailModal.tsx; the API enforces it so an
// order can never jump backwards (e.g. Completed -> Pending) or leave a final status.
//
// ACCEPTED -> ACCEPTED is "adjust time" (new prep time, countdown restarts).
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["ACCEPTED", "SCHEDULED", "REJECTED", "CANCELLED"],
  SCHEDULED: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["ACCEPTED", "READY", "CANCELLED"],
  READY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
}

// the statuses an order must currently have to move to `target`
export function statusesAllowedBefore(target: OrderStatus): OrderStatus[] {
  return (Object.keys(ALLOWED_TRANSITIONS) as OrderStatus[]).filter((from) =>
    ALLOWED_TRANSITIONS[from].includes(target)
  )
}
