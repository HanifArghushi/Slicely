import { revalidatePath } from "next/cache"

// Public data that is cached on the server to keep database egress low.
// Call these after any change so customers see it on their next request.

// /api/menu: categories, items and shared data (cached for 1 hour)
export function revalidateMenu() {
  revalidatePath("/api/menu")
}

// /api/discounts/active: the currently active discount (cached for 1 minute)
export function revalidateActiveDiscount() {
  revalidatePath("/api/discounts/active")
}
