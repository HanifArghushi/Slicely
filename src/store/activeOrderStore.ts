import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ActiveOrderState {
  orderId: string | null
  orderNumber: number | null
  setActiveOrder: (orderId: string, orderNumber: number) => void
  clearActiveOrder: () => void
}

export const useActiveOrderStore = create<ActiveOrderState>()(
  persist(
    (set) => ({
      orderId: null,
      orderNumber: null,
      
      setActiveOrder: (orderId: string, orderNumber: number) => {
        set({ orderId, orderNumber })
      },
      
      clearActiveOrder: () => {
        set({ orderId: null, orderNumber: null })
      },
    }),
    {
      name: "slicely-active-order",
    }
  )
)
