import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * here we generate a unique ID for cart items
 * and we use this format: cart_<timestamp>_<random string>
 */
export function generateCartItemId(): string {
  return `cart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

export interface CartItemModifier {
  id: string
  name: string
  price: number
}
// the new discount interface
export interface ActiveDiscount {
  id: string
  nameFi: string
  nameEn: string
  percentage: number
  categoryIds: string[]  // Empty = applies to all
}

export interface CartItem {
  cartItemId: string           // Unique ID for this cart entry
  itemId: string               // Menu item ID
  categoryId: string           //category ID for discount calculation
  name: { fi: string; en: string }
  quantity: number
  
  // Size (for pizzas, drinks, etc.)
  size?: {
    id: string
    name: { fi: string; en: string }
  }
  
  // Quantity option (for Buffalo Wings, Chicken Nuggets)
  quantityOption?: {
    quantity: number
    price: number
  }
  
  // Size selection (for Sharing Platter)
  sizeSelection?: {
    id: string
    name: { fi: string; en: string }
    price: number
  }
  
  // Modifiers
  glutenFree?: boolean         // +€2
  extraMeat?: boolean          // +€3
  
  // Toppings
  selectedToppings?: string[]  // For "Build Your Own" pizza
  extraToppings?: string[]     // Extra toppings at +€1 each
  
  // Spices (free)
  spices?: string[]
  
  // Meal option
  isMeal?: boolean
  mealDrink?: string
  mealPriceAddition?: number
  
  // Side (for Nuggets)
  side?: {
    id: string
    name: { fi: string; en: string }
    price: number
  }
  
  // Special instructions
  specialInstructions?: string
  
  // Pricing
  basePrice: number
  unitPrice: number            // Price per unit with all modifiers
  totalPrice: number           // unitPrice * quantity
}

interface CartState {
  items: CartItem[]
  activeDiscount: ActiveDiscount | null
  
  //Actions
  addItem: (item: CartItem) => void
  removeItem: (cartItemId: string) => void
  updateQuantity: (cartItemId: string, quantity: number) => void
  clearCart: () => void
  setActiveDiscount: (discount: ActiveDiscount | null) => void
  fetchActiveDiscount: () => Promise<void>
  
  //Computed
  getItemCount: () => number
  getSubtotal: () => number
  getDiscountAmount: () => number
  getTotal: () => number
  isDiscountApplicable: () => boolean
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      activeDiscount: null,
      
      addItem: (item) => {
        set((state) => ({
          items: [...state.items, item]
        }))
      },
      
      removeItem: (cartItemId) => {
        set((state) => ({
          items: state.items.filter((item) => item.cartItemId !== cartItemId)
        }))
      },
      
      updateQuantity: (cartItemId, quantity) => {
        if (quantity < 1) {
          get().removeItem(cartItemId)
          return
        }
        set((state) => ({
          items: state.items.map((item) =>
            item.cartItemId === cartItemId
              ? { ...item, quantity, totalPrice: item.unitPrice * quantity }
              : item
          )
        }))
      },
      
      clearCart: () => {
        set({ items: [] })
      },
      
      setActiveDiscount: (discount) => {
        set({ activeDiscount: discount })
      },
      
      fetchActiveDiscount: async () => {
        try {
          const res = await fetch("/api/discounts/active")
          if (res.ok) {
            const discount = await res.json()
            set({ activeDiscount: discount })
          }
        } catch (error) {
          console.error('Error fetching active discount:', error)
        }
      },
      
      getItemCount: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0)
      },
      
      getSubtotal: () => {
        return get().items.reduce((total, item) => total + item.totalPrice, 0)
      },
      
      isDiscountApplicable: () => {
        const { activeDiscount } = get()
        return !!activeDiscount
      },
      
      getDiscountAmount: () => {
        const { activeDiscount, items } = get()
        if (!activeDiscount || !get().isDiscountApplicable()) return 0
        
        //if categoryIds is empty then discount applies to all items
        if (!activeDiscount.categoryIds || activeDiscount.categoryIds.length === 0) {
          const subtotal = get().getSubtotal()
          return (subtotal * activeDiscount.percentage) / 100
        }
        
        // calculate discount only for eligible categories
        const eligibleTotal = items.reduce((total, item) => {
          if (activeDiscount.categoryIds.includes(item.categoryId)) {
            return total + item.totalPrice
          }
          return total
        }, 0)
        
        return (eligibleTotal * activeDiscount.percentage) / 100
      },
      
      getTotal: () => {
        const subtotal = get().getSubtotal()
        const discount = get().getDiscountAmount()
        return subtotal - discount
      },
    }),
    {
      name: "slicely-cart",
    }
  )
)
