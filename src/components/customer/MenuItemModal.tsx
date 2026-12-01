'use client'

import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui'
import { CategoryFromAPI, MenuItemFromAPI, SharedDataFromAPI } from '@/types/api'
import { useLanguageStore } from '@/store/languageStore'
import { useCartStore, CartItem, generateCartItemId } from '@/store/cartStore'
import { Button } from '@/components/ui'

interface MenuItemModalProps {
  isOpen: boolean
  onClose: () => void
  item: MenuItemFromAPI | null
  category: CategoryFromAPI | null
  sharedData: SharedDataFromAPI | null
}

export function MenuItemModal({ isOpen, onClose, item, category, sharedData }: MenuItemModalProps) {
  const { language } = useLanguageStore()
  const [selectedSize, setSelectedSize] = useState<string>('')
  const [glutenFreeSelected, setGlutenFreeSelected] = useState(false)
  const [extraMeatSelected, setExtraMeatSelected] = useState(false)
  const [mealSelected, setMealSelected] = useState(false)
  const [selectedDrink, setSelectedDrink] = useState<string>('')
  const [selectedExtraToppings, setSelectedExtraToppings] = useState<Set<string>>(new Set())
  const [selectedToppings, setSelectedToppings] = useState<Set<string>>(new Set())
  const [selectedSpices, setSelectedSpices] = useState<Set<string>>(new Set())
  const [quantity, setQuantity] = useState(1)
  const [selectedQuantityOption, setSelectedQuantityOption] = useState<number | null>(null)
  const [selectedSide, setSelectedSide] = useState<string | null>(null)
  const [specialInstructions, setSpecialInstructions] = useState('')

  // Reset state when modal opens with new item
  /* eslint-disable react-hooks/set-state-in-effect -- Modal reset pattern is intentional */
  useEffect(() => {
    if (isOpen && item && category) {
      setGlutenFreeSelected(false)
      setExtraMeatSelected(false)
      setMealSelected(false)
      setSelectedDrink('')
      setSelectedExtraToppings(new Set())
      setSelectedToppings(new Set())
      setSelectedSpices(new Set())
      setQuantity(1)
      setSelectedSide(null)
      setSpecialInstructions('')
      
      // Auto-select first quantity option for quantity_selection or quantity_with_sides items
      const quantityOpts = item.specialLogic?.quantity_options as { quantity: number; price: number }[] | undefined
      if ((category.type === 'quantity_selection' || item.specialLogic?.type === 'quantity_with_sides') && quantityOpts && quantityOpts.length > 0) {
        // Select the minimum quantity option
        const minOption = quantityOpts.reduce((min, opt) => opt.quantity < min.quantity ? opt : min, quantityOpts[0])
        setSelectedQuantityOption(minOption.quantity)
      } else {
        setSelectedQuantityOption(null)
      }
      
      // Auto-select first size option for size_selection items
      const sizeOpts = item.specialLogic?.size_options as { id: string; price: number }[] | undefined
      if (item.specialLogic?.type === 'size_selection' && sizeOpts && sizeOpts.length > 0) {
        setSelectedSize(sizeOpts[0].id)
      } else {
        setSelectedSize('')
      }
    }
  }, [isOpen, item?.itemId, item, category])
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!item || !category || !sharedData) return null

  const name = language === 'fi' ? item.nameFi : item.nameEn
  const contents = language === 'fi' ? item.contentsFi : item.contentsEn

  // Get sizes based on category type
  const getSizes = () => {
    if (!category.sizeOptions) return []
    
    const sizeKey = category.sizeOptions
    if (sizeKey === 'pizza_sizes' && sharedData.pizza_sizes) {
      return Object.values(sharedData.pizza_sizes).sort((a, b) => a.order - b.order)
    }
    if (sizeKey === 'signature_pizza_sizes' && sharedData.signature_pizza_sizes) {
      return Object.values(sharedData.signature_pizza_sizes).sort((a, b) => a.order - b.order)
    }
    if (sizeKey === 'drink_sizes' && sharedData.drink_sizes) {
      return Object.values(sharedData.drink_sizes).sort((a, b) => a.order - b.order)
    }
    return []
  }

  const sizes = getSizes()
  const hasSizes = sizes.length > 0

  // Check if this is a pizza category (for showing pizza-specific options)
  const isPizzaCategory = category.type === 'sized_pizza'
  
  // Check if gluten-free option should be shown
  // Only for categories that list "gluten_free_base" in modifier_refs, and only when "normal" size is selected
  const isGlutenFreeAvailable =
    selectedSize === "normal" &&
    category.modifierRefs?.includes("gluten_free_base")

  // Check if item has special logic (like "Build Your Own" topping selection)
  const hasSpecialLogic = item.specialLogic?.type === 'topping_selection'
  // Get the free topping count and extra price from special_logic
  const toppingCount = hasSpecialLogic ? (item.specialLogic.free_count || 4) : 0
  const extraToppingPrice = hasSpecialLogic ? (item.specialLogic.extra_price_per_unit || 1.00) : 1.00

  // Check if extra toppings should be shown (after size is selected for pizzas)
  // Exclude "Build Your Own" items - they have unlimited topping selection with different pricing
  const showExtraToppings = 
    selectedSize && 
    isPizzaCategory && 
    category.modifierRefs?.includes('extra_topping') &&
    !hasSpecialLogic

  // Check if spices should be shown (after size is selected for pizzas)
  const showSpices = selectedSize && isPizzaCategory && sharedData.spices?.length > 0

  // Check if extra meat option should be shown (grill plates and wraps)
  const showExtraMeat = category.modifierRefs?.includes('extra_meat')
  const extraMeatPrice = sharedData.modifier_definitions?.extra_meat?.price || 3

  // Check if this is a quantity selection category (like Buffalo Wings)
  const isQuantitySelection = category.type === 'quantity_selection'
  
  // Check if this is a quantity_with_sides item (like Chicken Nuggets)
  const isQuantityWithSides = item.specialLogic?.type === 'quantity_with_sides'
  const quantityOptions = item.specialLogic?.quantity_options || []
  const sideOptions = item.specialLogic?.side_options as { 
    description: { fi: string; en: string }; 
    price_per_side: number; 
    sides: { id: string; name: { fi: string; en: string } }[] 
  } | undefined
  const sidePrice = sideOptions?.price_per_side || 0
  
  // Check if this is a size_selection item (like Sharing Platter)
  const isSizeSelection = item.specialLogic?.type === 'size_selection'
  const sizeSelectionOptions = item.specialLogic?.size_options as { 
    id: string; 
    name: { fi: string; en: string }; 
    price: number;
    description: { fi: string; en: string }
  }[] | undefined
  
  const categoryMealOption = category.mealOption
  const hasQuantityMealOption = isQuantitySelection && categoryMealOption?.price_addition !== undefined
  const quantityMealAddition = hasQuantityMealOption ? categoryMealOption.price_addition : 0

  // Check if meal option is available (for burgers)
  const hasMealOption = category.type === 'burger_with_meals' && item.prices.meal !== undefined
  const mealPrice = item.prices.meal || 0
  const burgerBasePrice = (() => {
    // For burgers, find the non-meal price
    const prices = item.prices
    for (const [key, value] of Object.entries(prices)) {
      if (key !== 'meal' && typeof value === 'number') {
        return value
      }
    }
    return 0
  })()
  const mealUpgradePrice = hasMealOption ? mealPrice - burgerBasePrice : 0

  // Get price based on selected size or meal
  const getBasePrice = (): number => {
    // For quantity selection items (like Buffalo Wings)
    if (isQuantitySelection && selectedQuantityOption !== null) {
      const option = quantityOptions.find((opt: { quantity: number; price: number }) => opt.quantity === selectedQuantityOption)
      if (option) {
        let basePrice = option.price
        if (mealSelected && hasQuantityMealOption) {
          basePrice += quantityMealAddition
        }
        return basePrice
      }
    }

    // For quantity_with_sides items (like Chicken Nuggets)
    if (isQuantityWithSides && selectedQuantityOption !== null) {
      const option = quantityOptions.find((opt: { quantity: number; price: number }) => opt.quantity === selectedQuantityOption)
      if (option) {
        let basePrice = option.price
        // Add side price if a side is selected
        if (selectedSide) {
          basePrice += sidePrice
        }
        return basePrice
      }
    }

    // For size_selection items (like Sharing Platter)
    if (isSizeSelection && selectedSize && sizeSelectionOptions) {
      const option = sizeSelectionOptions.find(opt => opt.id === selectedSize)
      if (option) {
        return option.price
      }
    }

    // For burgers with meal option
    if (hasMealOption) {
      return mealSelected ? mealPrice : burgerBasePrice
    }

    if (!selectedSize && hasSizes) {
      return 0
    }

    if (selectedSize && item.prices[selectedSize] !== undefined) {
      return item.prices[selectedSize]
    }

    if (item.prices.default !== undefined) {
      return item.prices.default
    }

    const firstPrice = Object.values(item.prices)[0]
    return typeof firstPrice === 'number' ? firstPrice : 0
  }

  // Calculate total price with modifiers
  const calculateTotalPrice = (): number => {
    let total = getBasePrice()
    
    // Add gluten-free price if selected
    if (glutenFreeSelected && isGlutenFreeAvailable) {
      const glutenFreeMod = sharedData.modifier_definitions?.gluten_free_base
      if (glutenFreeMod?.price) {
        total += glutenFreeMod.price
      }
    }
    
    // Add extra toppings price (for regular pizzas with extra toppings)
    if (selectedExtraToppings.size > 0) {
      const extraToppingMod = sharedData.modifier_definitions?.extra_topping
      if (extraToppingMod?.price_per_unit) {
        total += selectedExtraToppings.size * extraToppingMod.price_per_unit
      }
    }
    
    // Add Build Your Own extra toppings (first N are free, then extra_price_per_unit each)
    if (hasSpecialLogic && selectedToppings.size > toppingCount) {
      const extraCount = selectedToppings.size - toppingCount
      total += extraCount * extraToppingPrice
    }
    
    // Add extra meat price if selected
    if (extraMeatSelected && showExtraMeat) {
      total += extraMeatPrice
    }
    
    return total * quantity
  }

  const totalPrice = calculateTotalPrice()

  // Handle topping toggle (for "Build Your Own" items)
  const toggleTopping = (toppingId: string) => {
    const newToppings = new Set(selectedToppings)
    if (newToppings.has(toppingId)) {
      newToppings.delete(toppingId)
    } else {
      newToppings.add(toppingId)
    }
    setSelectedToppings(newToppings)
  }

  // Handle extra topping toggle
  const toggleExtraTopping = (toppingId: string) => {
    const newToppings = new Set(selectedExtraToppings)
    if (newToppings.has(toppingId)) {
      newToppings.delete(toppingId)
    } else {
      newToppings.add(toppingId)
    }
    setSelectedExtraToppings(newToppings)
  }

  // Handle spice toggle
  const toggleSpice = (spiceId: string) => {
    const newSpices = new Set(selectedSpices)
    if (newSpices.has(spiceId)) {
      newSpices.delete(spiceId)
    } else {
      newSpices.add(spiceId)
    }
    setSelectedSpices(newSpices)
  }

  // Handle size change - reset dependent options
  const handleSizeChange = (sizeId: string) => {
    setSelectedSize(sizeId)
    // Reset gluten-free if switching away from normal
    if (sizeId !== 'normal') {
      setGlutenFreeSelected(false)
    }
  }

  // Handle meal toggle
  const handleMealToggle = () => {
    const newMealSelected = !mealSelected
    setMealSelected(newMealSelected)
    // Reset drink selection when meal is deselected
    if (!newMealSelected) {
      setSelectedDrink('')
    }
  }

  const handleAddToCart = () => {
    const { addItem } = useCartStore.getState()
    
    const cartItem: CartItem = {
      cartItemId: generateCartItemId(),
      itemId: item.itemId,
      categoryId: category.categoryId,
      name: { fi: item.nameFi, en: item.nameEn },
      quantity,
      basePrice: getBasePrice(),
      unitPrice: totalPrice / quantity,
      totalPrice: totalPrice,
      specialInstructions: specialInstructions.trim() || undefined,
    }
    
    // here we add size if selected (for regular sized items)
    if (selectedSize && hasSizes) {
      const sizeData = sizes.find(s => s.id === selectedSize)
      if (sizeData) {
        cartItem.size = {
          id: selectedSize,
          name: sizeData.name,
        }
      }
    }
    
    // here we add quantity option (Buffalo Wings, Chicken Nuggets)
    if ((isQuantitySelection || isQuantityWithSides) && selectedQuantityOption !== null) {
      const option = quantityOptions.find((opt: { quantity: number; price: number }) => 
        opt.quantity === selectedQuantityOption
      )
      if (option) {
        cartItem.quantityOption = option
      }
    }
    
    // here the customer can select sizes (Sharing Platter)
    if (isSizeSelection && selectedSize && sizeSelectionOptions) {
      const option = sizeSelectionOptions.find(opt => opt.id === selectedSize)
      if (option) {
        cartItem.sizeSelection = {
          id: option.id,
          name: option.name,
          price: option.price,
        }
      }
    }
    
    // Add modifiers
    if (glutenFreeSelected && isGlutenFreeAvailable) {
      cartItem.glutenFree = true
    }
    if (extraMeatSelected && showExtraMeat) {
      cartItem.extraMeat = true
    }
    
    // add toppings (convert IDs to display names)
    if (hasSpecialLogic && selectedToppings.size > 0 && sharedData?.pizza_toppings_list) {
      const toppingNames = Array.from(selectedToppings).map(id => {
        const topping = sharedData.pizza_toppings_list.find(t => t.id === id)
        return topping ? (language === 'fi' ? topping.name.fi : topping.name.en) : id
      })
      cartItem.selectedToppings = toppingNames
    }
    if (selectedExtraToppings.size > 0 && sharedData?.pizza_toppings_list) {
      const extraToppingNames = Array.from(selectedExtraToppings).map(id => {
        const topping = sharedData.pizza_toppings_list.find(t => t.id === id)
        return topping ? (language === 'fi' ? topping.name.fi : topping.name.en) : id
      })
      cartItem.extraToppings = extraToppingNames
    }
    
    // add spices (convert IDs to display names)
    if (selectedSpices.size > 0 && sharedData?.spices) {
      const spiceNames = Array.from(selectedSpices).map(id => {
        const spice = sharedData.spices.find(s => s.id === id)
        return spice ? (language === 'fi' ? spice.name.fi : spice.name.en) : id
      })
      cartItem.spices = spiceNames
    }
    
    // add meal option
    if (mealSelected && (hasMealOption || hasQuantityMealOption)) {
      cartItem.isMeal = true
      cartItem.mealDrink = selectedDrink
      cartItem.mealPriceAddition = hasMealOption ? mealUpgradePrice : quantityMealAddition
    }
    
    // add   side (Nuggets)
    if (selectedSide && sideOptions) {
      const side = sideOptions.sides.find((s: { id: string; name: { fi: string; en: string } }) => s.id === selectedSide)
      if (side) {
        cartItem.side = {
          id: side.id,
          name: side.name,
          price: sidePrice,
        }
      }
    }
    
    addItem(cartItem)
    onClose()
  }

  // Check if order can be added
  const isOrderValid = (): boolean => {
    // For quantity selection items, require quantity selection
    if (isQuantitySelection && selectedQuantityOption === null) return false
    // For quantity_with_sides items, require quantity selection
    if (isQuantityWithSides && selectedQuantityOption === null) return false
    // For size_selection items, require size selection
    if (isSizeSelection && !selectedSize) return false
    // For sized items, require size selection
    if (hasSizes && !selectedSize) return false
    // For meal with drink, require drink selection
    if (mealSelected && (hasMealOption || hasQuantityMealOption) && !selectedDrink) return false
    // For "Build Your Own" items, require at least the minimum number of toppings
    if (hasSpecialLogic && selectedToppings.size < toppingCount) return false
    return true
  }

  // Get price display text
  const getPriceDisplay = (): string => {
    if (isQuantitySelection || isQuantityWithSides) {
      if (selectedQuantityOption === null) {
        return language === 'fi' ? 'Valitse määrä' : 'Select quantity'
      }
      return `€${calculateTotalPrice().toFixed(2)}`
    }
    if (isSizeSelection) {
      if (!selectedSize) {
        return language === 'fi' ? 'Valitse koko' : 'Select size'
      }
      return `€${calculateTotalPrice().toFixed(2)}`
    }
    // for "Build Your Own" items, show how many more toppings are needed
    if (hasSpecialLogic && selectedToppings.size < toppingCount) {
      const remaining = toppingCount - selectedToppings.size
      return language === 'fi' 
        ? `Valitse ${remaining} täyte${remaining > 1 ? 'ttä' : ''}` 
        : `Select ${remaining} more topping${remaining > 1 ? 's' : ''}`
    }
    if (hasMealOption || !hasSizes) {
      return `€${calculateTotalPrice().toFixed(2)}`
    }
    if (selectedSize) {
      return `€${calculateTotalPrice().toFixed(2)}`
    }
    return language === 'fi' ? 'Valitse koko' : 'Select size'
  }

  //sticky footer with quantity controls and Add to Cart button
  const stickyFooter = (
    <div className="flex items-center gap-3">
      {/* quantity controls */}
      <div className="flex items-center border border-gray-200 rounded-lg flex-shrink-0">
        <button
          onClick={() => setQuantity(Math.max(1, quantity - 1))}
          className="w-10 h-10 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-l-lg text-xl font-medium"
        >
          −
        </button>
        <span className="w-10 h-10 flex items-center justify-center font-semibold text-gray-900 border-x border-gray-200">
          {quantity}
        </span>
        <button
          onClick={() => setQuantity(quantity + 1)}
          className="w-10 h-10 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-r-lg text-xl font-medium"
        >
          +
        </button>
      </div>
      
      {/*add to cart button with price being showed next to eachother*/}
      <Button
        onClick={handleAddToCart}
        variant="primary"
        size="lg"
        className="flex-1 flex items-center justify-center gap-1 sm:gap-2 text-sm sm:text-base"
        disabled={!isOrderValid()}
      >
        {/*show topping requirement message for Build Your Own items, otherwise show Add to cart + price */}
        {hasSpecialLogic && selectedToppings.size < toppingCount ? (
          <span className="truncate">
            {language === 'fi' 
              ? `Valitse ${toppingCount - selectedToppings.size} täyte${(toppingCount - selectedToppings.size) > 1 ? 'ttä' : ''}` 
              : `Select ${toppingCount - selectedToppings.size} more topping${(toppingCount - selectedToppings.size) > 1 ? 's' : ''}`}
          </span>
        ) : (
          <>
            <span className="truncate">{language === 'fi' ? 'Lisää' : 'Add to cart'}</span>
            <span className="font-bold flex-shrink-0">€{totalPrice.toFixed(2)}</span>
          </>
        )}
      </Button>
    </div>
  )

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" title={name} footer={stickyFooter}>
      <div className="space-y-6">
        {/* Item Info */}
        <div>
          {contents && <p className="text-gray-600 mb-2">{contents}</p>}
          <p className="text-3xl font-bold text-red-600">
            {getPriceDisplay()}
          </p>
        </div>

        {/* Size Selection - Always shown first for sized items */}
        {hasSizes && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">
              {language === 'fi' ? 'Koko' : 'Size'} <span className="text-red-600">*</span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {sizes.map((size) => {
                const sizeName = language === 'fi' ? size.name.fi : size.name.en
                const sizePrice = item.prices[size.id]
                // Skip if this size doesn't exist for this item
                if (typeof sizePrice !== 'number') return null
                return (
                  <button
                    key={size.id}
                    onClick={() => handleSizeChange(size.id)}
                    className={`p-3 border-2 rounded-lg transition-colors ${
                      selectedSize === size.id
                        ? 'border-red-600 bg-red-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-medium text-gray-900">{sizeName}</div>
                    <div className="text-sm text-gray-600">€{sizePrice.toFixed(2)}</div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Quantity Selection - For items with quantity options (like Buffalo Wings) */}
        {isQuantitySelection && quantityOptions.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">
              {language === 'fi' ? 'Valitse määrä' : 'Select Quantity'} <span className="text-red-600">*</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {quantityOptions.map((option: { quantity: number; price: number }) => {
                const isSelected = selectedQuantityOption === option.quantity
                const displayPrice = mealSelected && hasQuantityMealOption 
                  ? option.price + quantityMealAddition 
                  : option.price
                return (
                  <button
                    key={option.quantity}
                    onClick={() => setSelectedQuantityOption(option.quantity)}
                    className={`p-3 border-2 rounded-lg transition-colors ${
                      isSelected
                        ? 'border-red-600 bg-red-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-medium text-gray-900">
                      {option.quantity} {language === 'fi' ? 'kpl' : 'pcs'}
                    </div>
                    <div className="text-sm text-gray-600">€{displayPrice.toFixed(2)}</div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Meal Option for Quantity Selection items (like Buffalo Wings) */}
        {hasQuantityMealOption && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">
              {language === 'fi' ? 'Ateria' : 'Meal'}
            </h3>
            <label className="flex items-start p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors border-gray-200">
              <input
                type="checkbox"
                checked={mealSelected}
                onChange={() => {
                  setMealSelected(!mealSelected)
                  if (!mealSelected) {
                    setSelectedDrink('')
                  }
                }}
                className="w-5 h-5 text-red-600 rounded focus:ring-red-500 mt-0.5"
              />
              <div className="ml-3 flex-grow">
                <div className="font-medium text-gray-900">
                  {language === 'fi' 
                    ? categoryMealOption?.name?.fi || 'Ateria'
                    : categoryMealOption?.name?.en || 'Meal'}
                </div>
                <div className="text-sm text-gray-500">
                  {language === 'fi' 
                    ? categoryMealOption?.description?.fi || 'Sisältää ranskalaiset ja juoman (0.33L)'
                    : categoryMealOption?.description?.en || 'Includes fries and drink (0.33L)'}
                </div>
              </div>
              <span className="text-gray-700 font-medium">+€{quantityMealAddition.toFixed(2)}</span>
            </label>
            
            {/* Drink selection for quantity meal */}
            {mealSelected && (
              <div className="mt-4">
                <h4 className="font-medium text-gray-900 mb-2">
                  {language === 'fi' ? 'Valitse juoma (0.33L)' : 'Choose drink (0.33L)'} <span className="text-red-600">*</span>
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {sharedData.standard_drinks_list?.map((drink: string) => (
                    <button
                      key={drink}
                      onClick={() => setSelectedDrink(drink)}
                      className={`p-2 border-2 rounded-lg text-sm transition-colors ${
                        selectedDrink === drink
                          ? 'border-red-600 bg-red-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {drink}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quantity with Sides Selection - For items like Chicken Nuggets */}
        {isQuantityWithSides && quantityOptions.length > 0 && (
          <div className="space-y-4">
            {/* Quantity Selection */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">
                {language === 'fi' ? 'Valitse määrä' : 'Select Quantity'} <span className="text-red-600">*</span>
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {quantityOptions.map((option: { quantity: number; price: number }) => {
                  const isSelected = selectedQuantityOption === option.quantity
                  const displayPrice = selectedSide ? option.price + sidePrice : option.price
                  return (
                    <button
                      key={option.quantity}
                      onClick={() => setSelectedQuantityOption(option.quantity)}
                      className={`p-3 border-2 rounded-lg transition-colors ${
                        isSelected
                          ? 'border-red-600 bg-red-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="font-medium text-gray-900">
                        {option.quantity} {language === 'fi' ? 'kpl' : 'pcs'}
                      </div>
                      <div className="text-sm text-gray-600">€{displayPrice.toFixed(2)}</div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Side Options */}
            {sideOptions && sideOptions.sides.length > 0 && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  {language === 'fi' ? sideOptions.description.fi : sideOptions.description.en}
                </h3>
                <div className="space-y-2">
                  {sideOptions.sides.map((side) => {
                    const sideName = language === 'fi' ? side.name.fi : side.name.en
                    const isSelected = selectedSide === side.id
                    return (
                      <button
                        key={side.id}
                        onClick={() => setSelectedSide(isSelected ? null : side.id)}
                        className={`w-full flex items-center justify-between p-3 border-2 rounded-lg transition-colors ${
                          isSelected
                            ? 'border-red-600 bg-red-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <span className="font-medium text-gray-900">{sideName}</span>
                        <span className="text-gray-600">+€{sidePrice.toFixed(2)}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Size Selection - For items like Sharing Platter */}
        {isSizeSelection && sizeSelectionOptions && sizeSelectionOptions.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">
              {language === 'fi' ? 'Valitse koko' : 'Select Size'} <span className="text-red-600">*</span>
            </h3>
            <div className="space-y-2">
              {sizeSelectionOptions.map((option) => {
                const optionName = language === 'fi' ? option.name.fi : option.name.en
                const optionDesc = language === 'fi' ? option.description.fi : option.description.en
                const isSelected = selectedSize === option.id
                return (
                  <button
                    key={option.id}
                    onClick={() => setSelectedSize(option.id)}
                    className={`w-full flex items-center justify-between p-4 border-2 rounded-lg transition-colors ${
                      isSelected
                        ? 'border-red-600 bg-red-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-left">
                      <div className="font-medium text-gray-900">{optionName}</div>
                      {optionDesc && (
                        <div className="text-sm text-gray-500">{optionDesc}</div>
                      )}
                    </div>
                    <span className="font-semibold text-gray-900">€{option.price.toFixed(2)}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Meal Option - For burgers */}
        {hasMealOption && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">
              {language === 'fi' ? 'Ateria' : 'Meal'}
            </h3>
            <label className="flex items-start p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors border-gray-200">
              <input
                type="checkbox"
                checked={mealSelected}
                onChange={handleMealToggle}
                className="w-5 h-5 mt-0.5 text-red-600 rounded focus:ring-red-500"
              />
              <div className="ml-3 flex-grow">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900">
                    {language === 'fi' ? 'Tee ateria' : 'Make it a meal'}
                  </span>
                  <span className="text-red-600 font-semibold">+€{mealUpgradePrice.toFixed(2)}</span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  {language === 'fi' 
                    ? 'Sisältää ranskalaiset ja juoman (0.33L)' 
                    : 'Includes french fries and drink (0.33L)'}
                </p>
              </div>
            </label>

            {/* Drink selection when meal is selected */}
            {mealSelected && (
              <div className="mt-4">
                <h4 className="font-medium text-gray-900 mb-2">
                  {language === 'fi' ? 'Valitse juoma (0.33L)' : 'Choose drink (0.33L)'}
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {sharedData.standard_drinks_list?.map((drink) => (
                    <button
                      key={drink}
                      onClick={() => setSelectedDrink(drink)}
                      className={`p-2 text-sm border-2 rounded-lg transition-colors ${
                        selectedDrink === drink
                          ? 'border-red-600 bg-red-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {drink}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Conditional sections - only show after size is selected */}
        {selectedSize && (
          <>
            {/* Gluten-Free Option - Only for normal size pizzas (signature pizzas have no gluten_free_base) */}
            {isGlutenFreeAvailable && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  {language === 'fi' ? 'Pohja' : 'Base'}
                </h3>
                <label className="flex items-center p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={glutenFreeSelected}
                    onChange={() => setGlutenFreeSelected(!glutenFreeSelected)}
                    className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                  />
                  <span className="ml-3 flex-grow font-medium text-gray-900">
                    {language === 'fi' ? 'Gluteeniton pohja' : 'Gluten-free base'}
                  </span>
                  <span className="text-gray-600">+€2.00</span>
                </label>
              </div>
            )}

            {/* Topping Selection for "Build Your Own" items - unlimited selection, first N free */}
            {hasSpecialLogic && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">
                  {language === 'fi' ? 'Täytteet' : 'Toppings'}
                </h3>
                <p className="text-sm text-gray-500 mb-2">
                  {language === 'fi' 
                    ? `(${toppingCount} ensimmäistä ilmaista, lisätäytteet +€${extraToppingPrice.toFixed(2)}/kpl)` 
                    : `(first ${toppingCount} free, extra toppings +€${extraToppingPrice.toFixed(2)} each)`}
                </p>
                <p className="text-sm text-gray-600 mb-3">
                  {language === 'fi' 
                    ? selectedToppings.size <= toppingCount
                      ? `Valittu: ${selectedToppings.size}/${toppingCount} ilmaista`
                      : `Valittu: ${selectedToppings.size} (${toppingCount} ilmaista + ${selectedToppings.size - toppingCount} lisätäytettä = +€${((selectedToppings.size - toppingCount) * extraToppingPrice).toFixed(2)})`
                    : selectedToppings.size <= toppingCount
                      ? `Selected: ${selectedToppings.size}/${toppingCount} free`
                      : `Selected: ${selectedToppings.size} (${toppingCount} free + ${selectedToppings.size - toppingCount} extra = +€${((selectedToppings.size - toppingCount) * extraToppingPrice).toFixed(2)})`}
                </p>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {sharedData.pizza_toppings_list.map((topping) => {
                    const toppingName = language === 'fi' ? topping.name.fi : topping.name.en
                    const isSelected = selectedToppings.has(topping.id)
                    return (
                      <label 
                        key={topping.id} 
                        className={`flex items-center p-2 border rounded-lg cursor-pointer ${
                          isSelected ? 'border-red-600 bg-red-50' : 'border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleTopping(topping.id)}
                          className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                        />
                        <span className="ml-2 text-sm text-gray-900">{toppingName}</span>
                      </label>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Extra Toppings - For adding more toppings at extra cost */}
            {showExtraToppings && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  {language === 'fi' ? 'Lisätäytteet' : 'Extra Toppings'}
                  <span className="text-sm font-normal text-gray-500 ml-2">
                    (+€1.00 {language === 'fi' ? 'kpl' : 'each'})
                  </span>
                </h3>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {sharedData.pizza_toppings_list.map((topping) => {
                    const toppingName = language === 'fi' ? topping.name.fi : topping.name.en
                    const isSelected = selectedExtraToppings.has(topping.id)
                    return (
                      <label 
                        key={topping.id} 
                        className={`flex items-center p-2 border rounded-lg cursor-pointer ${
                          isSelected ? 'border-red-600 bg-red-50' : 'border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleExtraTopping(topping.id)}
                          className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                        />
                        <span className="ml-2 text-sm text-gray-900">{toppingName}</span>
                      </label>
                    )
                  })}
                </div>
                {selectedExtraToppings.size > 0 && (
                  <p className="text-sm text-gray-600 mt-2">
                    {language === 'fi' 
                      ? `${selectedExtraToppings.size} lisätäytettä valittu (+€${selectedExtraToppings.size}.00)` 
                      : `${selectedExtraToppings.size} extra toppings selected (+€${selectedExtraToppings.size}.00)`}
                  </p>
                )}
              </div>
            )}

            {/* Spices */}
            {showSpices && (
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  {language === 'fi' ? 'Mausteet' : 'Spices'}
                  <span className="text-sm font-normal text-gray-500 ml-2">
                    ({language === 'fi' ? 'ilmainen' : 'free'})
                  </span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {sharedData.spices.map((spice) => {
                    const spiceName = language === 'fi' ? spice.name.fi : spice.name.en
                    const isSelected = selectedSpices.has(spice.id)
                    return (
                      <button
                        key={spice.id}
                        onClick={() => toggleSpice(spice.id)}
                        className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                          isSelected
                            ? 'bg-red-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {spiceName}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* Extra Meat Option - For grill plates and wraps */}
        {showExtraMeat && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">
              {language === 'fi' ? 'Lisävalinnat' : 'Add-ons'}
            </h3>
            <label className="flex items-center p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                checked={extraMeatSelected}
                onChange={() => setExtraMeatSelected(!extraMeatSelected)}
                className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
              />
              <span className="ml-3 flex-grow font-medium text-gray-900">
                {language === 'fi' ? 'Extra Liha' : 'Extra Meat'}
              </span>
              <span className="text-gray-600">+€{extraMeatPrice.toFixed(2)}</span>
            </label>
          </div>
        )}

        {/* Special Instructions */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">
            {language === 'fi' ? 'Erityistoiveet' : 'Special Instructions'}
            <span className="text-gray-400 font-normal text-sm ml-2">
              {language === 'fi' ? '(valinnainen)' : '(optional)'}
            </span>
          </h3>
          <textarea
            value={specialInstructions}
            onChange={(e) => setSpecialInstructions(e.target.value.slice(0, 200))}
            placeholder={language === 'fi' 
              ? 'Esim. "Ei sipulia", "Extra juustoa", "Hyvin paistettu"...'
              : 'E.g. "No onions", "Extra cheese", "Well done"...'}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
            rows={2}
            maxLength={200}
          />
          <p className="text-xs text-gray-400 mt-1 text-right">
            {specialInstructions.length}/200
          </p>
        </div>

        {/*validation Messages */}
        {isQuantitySelection && selectedQuantityOption === null && (
          <p className="text-sm text-red-500 text-center">
            {language === 'fi' ? 'Valitse määrä' : 'Please select quantity'}
          </p>
        )}
        {mealSelected && !selectedDrink && (
          <p className="text-sm text-red-500 text-center">
            {language === 'fi' ? 'Valitse juoma' : 'Please select a drink'}
          </p>
        )}
      </div>
    </Modal>
  )
}
