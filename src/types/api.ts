export interface MenuItemFromAPI {
  id: string
  itemId: string
  nameFi: string
  nameEn: string
  contentsFi: string | null
  contentsEn: string | null
  prices: Record<string, number>
  // because for spcific logic for some items contains dynamic JSON data which has varying
  // varying stracture, we use 'any' type here. and we have to tell eslint to ignore this line.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Dynamic JSON data from database
  specialLogic: any | null
  tags: string[]
  imageUrl: string | null
  isAvailable: boolean
  sortOrder: number
  categoryId: string
}

export interface CategoryFromAPI {
  id: string
  categoryId: string
  nameFi: string
  nameEn: string
  type: string
  sortOrder: number
  isActive: boolean
  sizeOptions: string | null
  modifierRefs: string[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Dynamic JSON structure from database
  mealOption: any | null
  baseContents: { fi: string; en: string } | null
  items: MenuItemFromAPI[]
}

export interface SharedDataFromAPI {
  pizza_sizes: Record<string, { id: string; name: { fi: string; en: string }; order: number }>
  signature_pizza_sizes: Record<string, { id: string; name: { fi: string; en: string }; order: number }>
  drink_sizes: Record<string, { id: string; name: { fi: string; en: string }; order: number }>
  spices: Array<{ id: string; name: { fi: string; en: string }; price: number }>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Dynamic JSON structure from database
  modifier_definitions: any
  pizza_toppings_list: Array<{ id: string; name: { fi: string; en: string } }>
  standard_drinks_list: string[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Dynamic JSON structure from database
  meal_templates: any
}

export interface MenuAPIResponse {
  categories: CategoryFromAPI[]
  sharedData: SharedDataFromAPI
}
