import { BilingualText } from './menu'

export type OrderStatus = 'PENDING' | 'ACCEPTED' | 'READY' | 'COMPLETED' | 'REJECTED' | 'CANCELLED'

export interface CartItemModifier {
  id: string
  name: string
  price: number
}

export interface CartItemTopping {
  id: string
  name: string
  price: number
}

export interface CartItemSize {
  id: string
  name: BilingualText
}

export interface CartItem {
  id: string
  itemId: string
  name: BilingualText
  quantity: number
  size?: CartItemSize
  modifiers?: CartItemModifier[]           // e.g., extra meat (+€3), gluten-free (+€2)
  toppings?: CartItemTopping[]             // Extra toppings (+€1 each)
  selectedToppings?: CartItemTopping[]     // Required toppings (free, e.g., 4 for "Build Your Own")
  spices?: CartItemModifier[]              // Free spices (oregano, garlic, etc.)
  
  // Meal option (burgers, wings)
  isMeal?: boolean
  mealDrink?: string                       // e.g., "Cola"

  specialInstructions?: string
  unitPrice: number
  totalPrice: number
}

export interface Order {
  id: string
  orderNumber: number
  customerName: string
  customerPhone: string
  items: CartItem[]
  subtotal: number
  total: number
  status: OrderStatus
  prepTime?: number
  specialInstructions?: string
  language: string
  createdAt: Date
  updatedAt: Date
  acceptedAt?: Date
  readyAt?: Date
  completedAt?: Date
  rejectedAt?: Date
  rejectionReason?: string
}

export interface CreateOrderInput {
  customerName: string
  customerPhone: string
  items: CartItem[]
  subtotal: number
  total: number
  specialInstructions?: string
  language: string
}