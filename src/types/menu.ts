// Bilingual text
export interface BilingualText {
  fi: string
  en: string
}

// Size options
export interface SizeOption {
  id: string
  name: BilingualText
  order: number
}

// Toppings
export interface Topping {
  id: string
  name: BilingualText
}

// Spices
export interface Spice {
  id: string
  name: BilingualText
  price: number
}

// Modifiers
export interface ModifierDefinition {
  id: string
  name: BilingualText
  price?: number
  pricePerUnit?: number
  type: 'toggle' | 'multi_select'
  sourceList?: string
  condition?: string
}

// Price structures
export interface SizedPrices {
  [sizeId: string]: number
}

// Special logic for customizable items (e.g., "Build Your Own" pizza)
export interface ToppingSelectionLogic {
  type: 'topping_selection'
  sourceList?: string
  freeCount: number // Number of free toppings included
  extraPricePerUnit: number // Price for each additional topping beyond free count
  description?: BilingualText
}

// Menu item
export interface MenuItem {
  id: string
  name: BilingualText
  contents?: BilingualText
  basePrices?: SizedPrices
  price?: number
  mealPrice?: number
  prices?: SizedPrices
  specialLogic?: ToppingSelectionLogic
  spiceOptions?: {
    sourceList: string
    pricePerUnit: number
  }
  tags?: string[]
}

// Category
export interface Category {
  categoryId: string
  name: BilingualText
  type: string
  sizeOptions?: string
  modifierRefs?: string[]
  mealOption?: {
    name: BilingualText
    description: BilingualText
    mealTemplate: string
  }
  spiceOptions?: string
  description?: BilingualText
  selectionTrigger?: {
    type: string
    requiredField?: string
    options?: string[]
  }
  items: MenuItem[]
}

// Shared data structure
export interface SharedData {
  pizzaSizes: Record<string, SizeOption>
  signaturePizzaSizes: Record<string, SizeOption>
  drinkSizes: Record<string, SizeOption>
  mealTemplates: Record<string, unknown>
  spices: Spice[]
  modifierDefinitions: Record<string, ModifierDefinition>
  standardDrinksList: string[]
  pizzaToppingsList: Topping[]
}

// Complete menu structure
export interface MenuData {
  restaurantMetadata: {
    name: string
    currency: string
    globalOptions: string[]
    version: string
  }
  sharedData: SharedData
  categories: Category[]
}